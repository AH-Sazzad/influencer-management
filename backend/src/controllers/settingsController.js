const prisma = require('../config/db');
const { startScheduler, stopScheduler, getCurrentCron } = require('../scheduler/index');
const cron = require('node-cron');

// GET /api/settings
const getSettings = async (req, res, next) => {
  try {
    const settings = await prisma.setting.findMany();
    const map = {};
    settings.forEach((s) => (map[s.key] = s.value));
    map.currentCronExpression = getCurrentCron();
    res.json({ success: true, data: map });
  } catch (error) {
    next(error);
  }
};

// PUT /api/settings
const updateSettings = async (req, res, next) => {
  try {
    const updates = req.body;

    // Validate cron expression if provided
    if (updates.schedulerCron) {
      if (!cron.validate(updates.schedulerCron)) {
        return res.status(400).json({
          success: false,
          message: `Invalid cron expression: "${updates.schedulerCron}"`,
        });
      }
    }

    await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );

    // Apply scheduler changes live without restart
    if (updates.schedulerCron !== undefined || updates.schedulerEnabled !== undefined) {
      const schedulerSetting = await prisma.setting.findUnique({ where: { key: 'schedulerEnabled' } });
      const cronSetting = await prisma.setting.findUnique({ where: { key: 'schedulerCron' } });
      const isEnabled = schedulerSetting?.value !== false;
      const cronExpr = cronSetting?.value || '0 20 * * *';

      if (isEnabled) {
        startScheduler(cronExpr);
      } else {
        stopScheduler();
      }
    }

    const allSettings = await prisma.setting.findMany();
    const map = {};
    allSettings.forEach((s) => (map[s.key] = s.value));
    map.currentCronExpression = getCurrentCron();

    res.json({ success: true, data: map, message: 'Settings updated successfully' });
  } catch (error) {
    next(error);
  }
};

// Called on server startup — seed defaults and start scheduler from DB config
const initDefaultSettings = async () => {
  const defaults = [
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
    {
      key: 'schedulerCron',
      value: '0 20 * * *',
      description: 'Cron expression for the scheduler (default: every day at 8 PM)',
    },
  ];

  for (const setting of defaults) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: { key: setting.key, value: setting.value, description: setting.description },
    });
  }

  // Boot scheduler from DB config
  const cronSetting = await prisma.setting.findUnique({ where: { key: 'schedulerCron' } });
  const schedulerSetting = await prisma.setting.findUnique({ where: { key: 'schedulerEnabled' } });
  const isEnabled = schedulerSetting?.value !== false;
  const cronExpr = cronSetting?.value || '0 20 * * *';

  if (isEnabled) {
    startScheduler(cronExpr);
  } else {
    console.log('[Scheduler] Disabled via settings. Not starting.');
  }
};

module.exports = { getSettings, updateSettings, initDefaultSettings };
