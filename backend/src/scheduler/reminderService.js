const moment = require('moment');
const prisma = require('../config/db');
const { sendEmail } = require('../config/mailer');
const { renderTemplate } = require('../utils/templateRenderer');

const REMINDER_SCHEDULE = [
  { type: 'week3', daysBeforeDate: 21, label: '3-week' },
  { type: 'week2', daysBeforeDate: 14, label: '2-week' },
  { type: 'week1', daysBeforeDate: 7, label: '1-week' },
];

/**
 * Resolve the correct EmailTemplate for an influencer + reminder slot.
 * Priority: per-influencer override → global default for slot
 */
const resolveTemplate = async (influencer, reminderType) => {
  // Per-influencer override
  const overrideId =
    reminderType === 'week3'
      ? influencer.week3TemplateId
      : reminderType === 'week2'
      ? influencer.week2TemplateId
      : influencer.week1TemplateId;

  if (overrideId) {
    const tpl = await prisma.emailTemplate.findUnique({ where: { id: overrideId } });
    if (tpl) return tpl;
  }

  // Global default
  return prisma.emailTemplate.findFirst({
    where: { reminderSlot: reminderType, isDefault: true },
  });
};

/**
 * Send the internal admin notification email
 */
const sendAdminNotification = async ({ influencer, reminderType, label, triggeredAt }) => {
  try {
    const setting = await prisma.setting.findUnique({ where: { key: 'adminNotificationEmails' } });
    const adminEmails =
      Array.isArray(setting?.value) && setting.value.length
        ? setting.value
        : (process.env.ADMIN_NOTIFICATION_EMAILS || '').split(',').map((e) => e.trim()).filter(Boolean);

    if (!adminEmails.length) {
      console.warn('[Scheduler] No admin notification emails configured.');
      return [];
    }

    const subject = `[Influencer Reminder] ${label} reminder sent to ${influencer.fullName}`;
    const html = `
      <h2>Internal Notification — Reminder Email Sent</h2>
      <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px">
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Influencer Name</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${influencer.fullName}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Influencer Email</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${influencer.email}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Reminder Sent</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${label} reminder</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Triggered At</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${moment(triggeredAt).format('MMMM D, YYYY HH:mm:ss')}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Subscription</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${influencer.subscriptionType}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;background:#f9fafb">Next Payment Date</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${moment(influencer.nextPaymentDate).format('MMMM D, YYYY')}</td></tr>
      </table>
    `;

    await sendEmail({ to: adminEmails.join(','), subject, html, skipWrapper: true });
    return adminEmails;
  } catch (err) {
    console.error('[Scheduler] Failed to send admin notification:', err.message);
    return [];
  }
};

/**
 * Process a single reminder for one influencer
 */
const processReminder = async (influencer, reminder) => {
  const { type, label } = reminder;
  const triggeredAt = new Date();

  // Check if already sent for the current scheduledForDate
  const alreadySent = await prisma.reminderLog.findFirst({
    where: {
      influencerId: influencer.id,
      reminderType: type,
      sentForDate: influencer.scheduledForDate,
    },
  });

  if (alreadySent) return;

  const template = await resolveTemplate(influencer, type);
  if (!template) {
    console.warn(`[Scheduler] No template for "${type}" — skipping "${influencer.fullName}"`);
    return;
  }

  const templateData = {
    name: influencer.fullName,
    date: influencer.nextPaymentDate,
    subscription: influencer.subscriptionType,
  };

  const subject = renderTemplate(template.subject, templateData);
  const html = renderTemplate(template.body, templateData);

  let status = 'success';
  let errorMsg = null;

  try {
    await sendEmail({ to: influencer.email, subject, html });

    // Record the reminder log
    await prisma.reminderLog.create({
      data: {
        influencerId: influencer.id,
        reminderType: type,
        sentAt: triggeredAt,
        sentForDate: influencer.scheduledForDate,
        templateId: template.id,
      },
    });

    const notifiedEmails = await sendAdminNotification({ influencer, reminderType: type, label, triggeredAt });

    await prisma.notificationLog.create({
      data: {
        influencerId: influencer.id,
        influencerName: influencer.fullName,
        influencerEmail: influencer.email,
        reminderType: type,
        triggeredAt,
        notifiedEmails,
        status: 'success',
      },
    });

    console.log(`[Scheduler] ✓ Sent ${label} reminder → "${influencer.fullName}" (${influencer.email})`);
  } catch (err) {
    status = 'failed';
    errorMsg = err.message;
    console.error(`[Scheduler] ✗ Failed ${label} reminder → "${influencer.fullName}": ${err.message}`);

    await prisma.notificationLog.create({
      data: {
        influencerId: influencer.id,
        influencerName: influencer.fullName,
        influencerEmail: influencer.email,
        reminderType: type,
        triggeredAt,
        notifiedEmails: [],
        status: 'failed',
        error: errorMsg,
      },
    });
  }
};

/**
 * Main daily job — runs once a day, checks all active influencers
 */
const runDailyScheduler = async () => {
  console.log(`[Scheduler] Running daily check at ${moment().format('YYYY-MM-DD HH:mm:ss')}`);

  const schedulerSetting = await prisma.setting.findUnique({ where: { key: 'schedulerEnabled' } });
  if (schedulerSetting?.value === false) {
    console.log('[Scheduler] Disabled via settings. Skipping.');
    return;
  }

  const today = moment().startOf('day');

  // Fetch influencers whose nextPaymentDate is between +7 and +21 days
  const influencers = await prisma.influencer.findMany({
    where: {
      isActive: true,
      nextPaymentDate: {
        gte: moment(today).add(7, 'days').startOf('day').toDate(),
        lte: moment(today).add(21, 'days').endOf('day').toDate(),
      },
    },
  });

  if (!influencers.length) {
    console.log('[Scheduler] No influencers with upcoming reminders today.');
    return;
  }

  console.log(`[Scheduler] ${influencers.length} influencer(s) to check.`);

  for (const influencer of influencers) {
    const daysUntil = moment(influencer.nextPaymentDate).startOf('day').diff(today, 'days');
    const matchingReminder = REMINDER_SCHEDULE.find((r) => r.daysBeforeDate === daysUntil);
    if (matchingReminder) {
      await processReminder(influencer, matchingReminder);
    }
  }

  console.log('[Scheduler] Daily check complete.');
};

module.exports = { runDailyScheduler };
