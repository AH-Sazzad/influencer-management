const prisma = require('../config/db');

// GET /api/notifications
const getNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, reminderType, status } = req.query;

    const where = {};
    if (reminderType) where.reminderType = reminderType;
    if (status) where.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [notifications, total] = await Promise.all([
      prisma.notificationLog.findMany({
        where,
        include: {
          influencer: {
            select: { id: true, fullName: true, email: true, subscriptionType: true },
          },
        },
        orderBy: { triggeredAt: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.notificationLog.count({ where }),
    ]);

    res.json({
      success: true,
      data: notifications,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getNotifications };
