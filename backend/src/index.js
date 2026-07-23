require('dotenv').config();
const express = require('express');
const cors = require('cors');
const prisma = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { initDefaultSettings } = require('./controllers/settingsController');
const { startScheduler } = require('./scheduler/index');

// Routes
const authRoutes = require('./routes/auth');
const influencerRoutes = require('./routes/influencers');
const templateRoutes = require('./routes/templates');
const settingsRoutes = require('./routes/settings');
const notificationRoutes = require('./routes/notifications');

const app = express();

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', timestamp: new Date() });
});

// Debug — check admin exists (remove after fixing)
app.get('/api/debug/admin', async (req, res) => {
  const admins = await prisma.admin.findMany({ select: { id: true, email: true, role: true } });
  res.json({ admins });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/influencers', influencerRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    // Verify Prisma can connect
    await prisma.$connect();
    console.log('✓ PostgreSQL connected via Prisma');

    // Seed default settings if missing
    await initDefaultSettings();

    // Start cron scheduler
    startScheduler();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

start();

module.exports = app;
