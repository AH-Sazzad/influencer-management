require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Default settings ────────────────────────────────────────────────────
  const defaultSettings = [
    {
      key: 'adminNotificationEmails',
      value: process.env.ADMIN_NOTIFICATION_EMAILS
        ? process.env.ADMIN_NOTIFICATION_EMAILS.split(',').map((e) => e.trim())
        : [],
      description: 'Admin emails that receive internal reminder notifications',
    },
    {
      key: 'schedulerEnabled',
      value: true,
      description: 'Enable or disable the daily email scheduler',
    },
  ];

  for (const setting of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log('✓ Default settings seeded');

  // ─── Default admin ────────────────────────────────────────────────────────
  const adminCount = await prisma.admin.count();
  if (adminCount === 0) {
    const hashed = await bcrypt.hash('admin123', 12);
    await prisma.admin.create({
      data: {
        name: 'Super Admin',
        email: 'admin@example.com',
        password: hashed,
        role: 'superadmin',
      },
    });
    console.log('✓ Default admin created — email: admin@example.com / password: admin123');
    console.log('  ⚠️  Change the password immediately after first login!');
  } else {
    console.log('✓ Admin already exists, skipping');
  }

  // ─── Default email templates ──────────────────────────────────────────────
  const templates = [
    {
      name: '3-Week Reminder — Default',
      reminderSlot: 'week3',
      isDefault: true,
      subject: 'Heads up, {{name}} — your {{subscription}} plan expires in 3 weeks',
      body: `Hi {{name}},

We wanted to give you an early heads-up that your {{subscription}} plan is scheduled to expire on {{date}} — that's just 3 weeks away.

To ensure uninterrupted access to all your benefits, we recommend reviewing your subscription details and renewing at your earliest convenience.

Here's a quick summary:
  • Plan: {{subscription}}
  • Expiry Date: {{date}}

If you have any questions about your plan or need help with renewal, our team is always happy to assist. Simply reply to this email or visit your account dashboard.

Thank you for being a valued member — we truly appreciate your continued support!

Warm regards,
The Influencer Management Team

---
You are receiving this email because you have an active subscription with us.
If you believe this was sent in error, please contact support.`,
    },
    {
      name: '2-Week Reminder — Default',
      reminderSlot: 'week2',
      isDefault: true,
      subject: 'Action needed, {{name}} — your {{subscription}} plan expires in 2 weeks',
      body: `Hi {{name}},

This is a friendly reminder that your {{subscription}} plan will expire on {{date}} — only 2 weeks from now.

We'd hate for you to lose access to your account and its features. Renewing now takes just a few minutes and keeps everything running smoothly without any interruption.

Your current plan details:
  • Plan: {{subscription}}
  • Expiry Date: {{date}}

What happens if I don't renew?
After your plan expires, your account will be downgraded and some features may become unavailable until you renew.

👉 Renew your plan now to stay active and keep your progress.

If you have any questions or need assistance, please don't hesitate to reach out to us — we're here to help.

Best regards,
The Influencer Management Team

---
You are receiving this email because your subscription is nearing its expiry date.`,
    },
    {
      name: '1-Week Reminder — Default',
      reminderSlot: 'week1',
      isDefault: true,
      subject: '⚠️ Last chance, {{name}} — your {{subscription}} plan expires in 7 days',
      body: `Hi {{name}},

This is your final reminder — your {{subscription}} plan expires on {{date}}, which is just 7 days away.

⏰ Time is running out! After this date, your account access may be limited or suspended until your subscription is renewed.

Plan Details:
  • Plan Type: {{subscription}}
  • Expiry Date: {{date}}

To avoid any disruption to your service, please renew your subscription before {{date}}.

Renewing is quick and easy:
  1. Log in to your account
  2. Go to Subscription Settings
  3. Select your preferred plan and complete payment

If you are experiencing any issues or have questions about billing, please contact our support team immediately and we will be happy to help.

We truly value having you as part of our community and hope to continue supporting you.

Act now — don't let your access lapse!

Regards,
The Influencer Management Team

---
This is an automated reminder. Your subscription expiry date is {{date}}.
Please do not reply directly to this email — contact support for assistance.`,
    },
  ];

  for (const tpl of templates) {
    await prisma.emailTemplate.upsert({
      where: { name: tpl.name },
      update: {
        subject: tpl.subject,
        body: tpl.body,
        isDefault: tpl.isDefault,
        reminderSlot: tpl.reminderSlot,
      },
      create: {
        name: tpl.name,
        subject: tpl.subject,
        body: tpl.body,
        isDefault: tpl.isDefault,
        reminderSlot: tpl.reminderSlot,
      },
    });
    console.log(`✓ Template seeded: "${tpl.name}"`);
  }

  console.log('🌱 Seeding complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
