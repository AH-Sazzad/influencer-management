const moment = require('moment');
const prisma = require('../config/db');

// Map frontend subscriptionType string to Prisma enum value
const toSubEnum = (str) => {
  const map = {
    'Free Trial': 'FreeTrial',
    Monthly: 'Monthly',
    Annual: 'Annual',
    Custom: 'Custom',
  };
  return map[str] || str;
};

// Map Prisma enum back to display string
const fromSubEnum = (val) => {
  const map = {
    FreeTrial: 'Free Trial',
    Monthly: 'Monthly',
    Annual: 'Annual',
    Custom: 'Custom',
  };
  return map[val] || val;
};

// Normalize an influencer record for the API response
// Adds _id alias so frontend works with both id and _id
const normalizeInfluencer = (inf) => ({
  ...inf,
  _id: inf.id,
  subscriptionType: fromSubEnum(inf.subscriptionType),
  templateOverrides: {
    week3: inf.week3TemplateId || null,
    week2: inf.week2TemplateId || null,
    week1: inf.week1TemplateId || null,
  },
});

const templateInclude = {
  week3Template: { select: { id: true, name: true, subject: true } },
  week2Template: { select: { id: true, name: true, subject: true } },
  week1Template: { select: { id: true, name: true, subject: true } },
  reminderLogs: { orderBy: { sentAt: 'asc' } },
};

// GET /api/influencers
const getInfluencers = async (req, res, next) => {
  try {
    const {
      search,
      subscriptionType,
      dateFrom,
      dateTo,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const where = { isActive: true };

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (subscriptionType) {
      where.subscriptionType = toSubEnum(subscriptionType);
    }

    if (dateFrom || dateTo) {
      where.nextPaymentDate = {};
      if (dateFrom) where.nextPaymentDate.gte = new Date(dateFrom);
      if (dateTo) where.nextPaymentDate.lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const allowedSortFields = ['fullName', 'email', 'subscriptionType', 'nextPaymentDate', 'createdAt'];
    const orderByField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [influencers, total] = await Promise.all([
      prisma.influencer.findMany({
        where,
        include: templateInclude,
        orderBy: { [orderByField]: sortOrder === 'asc' ? 'asc' : 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.influencer.count({ where }),
    ]);

    res.json({
      success: true,
      data: influencers.map(normalizeInfluencer),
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

// GET /api/influencers/:id
const getInfluencer = async (req, res, next) => {
  try {
    const influencer = await prisma.influencer.findUnique({
      where: { id: req.params.id },
      include: {
        week3Template: true,
        week2Template: true,
        week1Template: true,
        reminderLogs: { orderBy: { sentAt: 'asc' } },
      },
    });

    if (!influencer) {
      return res.status(404).json({ success: false, message: 'Influencer not found' });
    }

    res.json({ success: true, data: normalizeInfluencer(influencer) });
  } catch (error) {
    next(error);
  }
};

// Helper — convert empty string / falsy to null for FK fields
const toNullableId = (val) => (val && typeof val === 'string' && val.trim() !== '' ? val.trim() : null);

// POST /api/influencers
const createInfluencer = async (req, res, next) => {
  try {
    const { fullName, email, subscriptionType, nextPaymentDate, templateOverrides, notes } = req.body;

    const date = new Date(nextPaymentDate);

    // Sanitize template override IDs — empty string must become null
    const week3Id = toNullableId(templateOverrides?.week3);
    const week2Id = toNullableId(templateOverrides?.week2);
    const week1Id = toNullableId(templateOverrides?.week1);

    // Verify template IDs actually exist before inserting
    const templateIds = [week3Id, week2Id, week1Id].filter(Boolean);
    if (templateIds.length > 0) {
      const found = await prisma.emailTemplate.findMany({
        where: { id: { in: templateIds } },
        select: { id: true },
      });
      const foundIds = found.map((t) => t.id);
      const missing = templateIds.filter((id) => !foundIds.includes(id));
      if (missing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Template ID(s) not found: ${missing.join(', ')}`,
        });
      }
    }

    // Verify the admin still exists
    const adminExists = await prisma.admin.findUnique({
      where: { id: req.admin.id },
      select: { id: true },
    });

    const influencer = await prisma.influencer.create({
      data: {
        fullName,
        email,
        subscriptionType: toSubEnum(subscriptionType),
        nextPaymentDate: date,
        scheduledForDate: date,
        notes: notes || null,
        createdById: adminExists ? req.admin.id : null,
        week3TemplateId: week3Id,
        week2TemplateId: week2Id,
        week1TemplateId: week1Id,
      },
      include: templateInclude,
    });

    res.status(201).json({ success: true, data: normalizeInfluencer(influencer) });
  } catch (error) {
    next(error);
  }
};

// PUT /api/influencers/:id
const updateInfluencer = async (req, res, next) => {
  try {
    const { fullName, email, subscriptionType, nextPaymentDate, templateOverrides, notes, isActive } = req.body;

    const existing = await prisma.influencer.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Influencer not found' });
    }

    const updateData = {};
    if (fullName !== undefined) updateData.fullName = fullName;
    if (email !== undefined) updateData.email = email;
    if (notes !== undefined) updateData.notes = notes;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (subscriptionType !== undefined) updateData.subscriptionType = toSubEnum(subscriptionType);
    if (templateOverrides !== undefined) {
      if ('week3' in templateOverrides) updateData.week3TemplateId = toNullableId(templateOverrides.week3);
      if ('week2' in templateOverrides) updateData.week2TemplateId = toNullableId(templateOverrides.week2);
      if ('week1' in templateOverrides) updateData.week1TemplateId = toNullableId(templateOverrides.week1);
    }

    // Date change → reset reminder logs
    if (nextPaymentDate !== undefined) {
      const newDate = new Date(nextPaymentDate);
      const dateChanged = !moment(newDate).isSame(existing.nextPaymentDate, 'day');
      if (dateChanged) {
        updateData.nextPaymentDate = newDate;
        updateData.scheduledForDate = newDate;
        // Delete all existing reminder logs for this influencer
        await prisma.reminderLog.deleteMany({ where: { influencerId: existing.id } });
      }
    }

    const influencer = await prisma.influencer.update({
      where: { id: req.params.id },
      data: updateData,
      include: templateInclude,
    });

    res.json({ success: true, data: normalizeInfluencer(influencer) });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/influencers/:id
const deleteInfluencer = async (req, res, next) => {
  try {
    const existing = await prisma.influencer.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Influencer not found' });
    }

    await prisma.influencer.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Influencer deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// GET /api/influencers/stats/summary
const getStats = async (req, res, next) => {
  try {
    const today = moment().startOf('day').toDate();
    const in30Days = moment().add(30, 'days').endOf('day').toDate();

    const [total, upcomingPayments, bySubscriptionRaw] = await Promise.all([
      prisma.influencer.count({ where: { isActive: true } }),
      prisma.influencer.count({
        where: { isActive: true, nextPaymentDate: { gte: today, lte: in30Days } },
      }),
      prisma.influencer.groupBy({
        by: ['subscriptionType'],
        where: { isActive: true },
        _count: { subscriptionType: true },
      }),
    ]);

    const bySubscription = bySubscriptionRaw.map((s) => ({
      _id: fromSubEnum(s.subscriptionType),
      count: s._count.subscriptionType,
    }));

    res.json({ success: true, data: { total, bySubscription, upcomingPayments } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInfluencers,
  getInfluencer,
  createInfluencer,
  updateInfluencer,
  deleteInfluencer,
  getStats,
};
