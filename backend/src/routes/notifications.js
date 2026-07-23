const express = require('express');
const router = express.Router();
const { getNotifications } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const { runDailyScheduler } = require('../scheduler/reminderService');
const { sendEmail } = require('../config/mailer');

router.use(protect);

// GET /api/notifications
router.get('/', getNotifications);

// GET /api/notifications/count  — unread count for bell icon
router.get('/count', async (req, res, next) => {
  try {
    const prisma = require('../config/db');

    // Use the lastReadAt timestamp stored in settings per admin
    const key = `notifLastRead_${req.admin.id}`;
    const setting = await prisma.setting.findUnique({ where: { key } });
    const lastRead = setting?.value ? new Date(setting.value) : new Date(0);

    const count = await prisma.notificationLog.count({
      where: { triggeredAt: { gt: lastRead } },
    });

    res.json({ success: true, count });
  } catch (error) {
    next(error);
  }
});

// POST /api/notifications/mark-read — reset the bell counter
router.post('/mark-read', async (req, res, next) => {
  try {
    const prisma = require('../config/db');
    const key = `notifLastRead_${req.admin.id}`;
    await prisma.setting.upsert({
      where: { key },
      update: { value: new Date().toISOString() },
      create: { key, value: new Date().toISOString(), description: 'Last notification read timestamp' },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// POST /api/notifications/trigger-scheduler — run scheduler immediately
router.post('/trigger-scheduler', async (req, res, next) => {
  try {
    console.log('[Manual Trigger] Scheduler started by admin');
    const results = { processed: 0, sent: 0, failed: 0, skipped: 0 };

    // Run and wait for completion
    await runDailyScheduler();

    // Count results from last 2 minutes
    const prisma = require('../config/db');
    const since = new Date(Date.now() - 2 * 60 * 1000);
    const logs = await prisma.notificationLog.findMany({
      where: { triggeredAt: { gte: since } },
    });

    results.processed = logs.length;
    results.sent = logs.filter((l) => l.status === 'success').length;
    results.failed = logs.filter((l) => l.status === 'failed').length;

    res.json({
      success: true,
      message: `Scheduler completed. ${results.sent} reminder(s) sent, ${results.failed} failed.`,
      results,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/notifications/test-email — send a test email
router.post('/test-email', async (req, res, next) => {
  try {
    const { to, subject, body, influencerId } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({ success: false, message: 'to, subject, and body are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({ success: false, message: 'Invalid email address' });
    }

    // If an influencer was selected, render placeholders with their real data
    let renderedSubject = subject;
    let renderedBody = body;

    if (influencerId) {
      const prisma = require('../config/db');
      const { renderTemplate } = require('../utils/templateRenderer');
      const moment = require('moment');

      const influencer = await prisma.influencer.findUnique({ where: { id: influencerId } });
      if (influencer) {
        const subMap = { FreeTrial: 'Free Trial', Monthly: 'Monthly', Annual: 'Annual', Custom: 'Custom' };
        const data = {
          name: influencer.fullName,
          date: influencer.nextPaymentDate,
          subscription: subMap[influencer.subscriptionType] || influencer.subscriptionType,
        };
        renderedSubject = renderTemplate(subject, data);
        renderedBody = renderTemplate(body, data);
      }
    }

    const startTime = Date.now();
    await sendEmail({ to, subject: renderedSubject, html: renderedBody });
    const duration = Date.now() - startTime;

    res.json({
      success: true,
      message: `Test email sent successfully to ${to}`,
      duration: `${duration}ms`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `Failed to send email: ${error.message}`,
    });
  }
});

module.exports = router;
