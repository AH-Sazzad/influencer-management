const cron = require('node-cron');
const { runDailyScheduler } = require('./reminderService');

let currentTask = null;
let currentCronExpression = '0 20 * * *'; // default: 8 PM daily

/**
 * Start or restart the cron job with a given cron expression.
 * Destroys the existing task first so we don't double-schedule.
 */
const startScheduler = (cronExpression) => {
  const expr = cronExpression || currentCronExpression;

  if (!cron.validate(expr)) {
    console.error(`[Scheduler] Invalid cron expression: "${expr}". Keeping previous schedule.`);
    return false;
  }

  // Stop existing task
  if (currentTask) {
    currentTask.stop();
    currentTask = null;
  }

  currentCronExpression = expr;
  currentTask = cron.schedule(expr, async () => {
    console.log(`[Scheduler] Cron triggered at ${new Date().toISOString()}`);
    await runDailyScheduler();
  });

  console.log(`[Scheduler] Scheduled with cron: "${expr}"`);
  return true;
};

const stopScheduler = () => {
  if (currentTask) {
    currentTask.stop();
    currentTask = null;
    console.log('[Scheduler] Stopped.');
  }
};

const getCurrentCron = () => currentCronExpression;

// Allow running directly: node src/scheduler/index.js [--run-now]
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
  startScheduler();
  if (process.argv.includes('--run-now')) {
    runDailyScheduler();
  }
}

module.exports = { startScheduler, stopScheduler, getCurrentCron, runDailyScheduler };
