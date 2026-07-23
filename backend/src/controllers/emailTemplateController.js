const prisma = require('../config/db');

// GET /api/templates
const getTemplates = async (req, res, next) => {
  try {
    const templates = await prisma.emailTemplate.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: templates });
  } catch (error) {
    next(error);
  }
};

// GET /api/templates/defaults
const getDefaultTemplates = async (req, res, next) => {
  try {
    const defaults = await prisma.emailTemplate.findMany({
      where: { isDefault: true },
    });
    const result = {
      week3: defaults.find((t) => t.reminderSlot === 'week3') || null,
      week2: defaults.find((t) => t.reminderSlot === 'week2') || null,
      week1: defaults.find((t) => t.reminderSlot === 'week1') || null,
    };
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// GET /api/templates/:id
const getTemplate = async (req, res, next) => {
  try {
    const template = await prisma.emailTemplate.findUnique({ where: { id: req.params.id } });
    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }
    res.json({ success: true, data: template });
  } catch (error) {
    next(error);
  }
};

// POST /api/templates
const createTemplate = async (req, res, next) => {
  try {
    const { name, subject, body, isDefault, reminderSlot } = req.body;

    // If marking as default for a slot, unset previous default
    if (isDefault && reminderSlot) {
      await prisma.emailTemplate.updateMany({
        where: { reminderSlot, isDefault: true },
        data: { isDefault: false },
      });
    }

    const template = await prisma.emailTemplate.create({
      data: {
        name,
        subject,
        body,
        isDefault: isDefault || false,
        reminderSlot: reminderSlot || null,
        createdById: req.admin.id,
      },
    });

    res.status(201).json({ success: true, data: template });
  } catch (error) {
    next(error);
  }
};

// PUT /api/templates/:id
const updateTemplate = async (req, res, next) => {
  try {
    const existing = await prisma.emailTemplate.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }

    const { name, subject, body, isDefault, reminderSlot } = req.body;

    const newSlot = reminderSlot !== undefined ? (reminderSlot || null) : existing.reminderSlot;
    const newDefault = isDefault !== undefined ? isDefault : existing.isDefault;

    // If setting as default for a slot, unset others
    if (newDefault && newSlot) {
      await prisma.emailTemplate.updateMany({
        where: { reminderSlot: newSlot, isDefault: true, id: { not: existing.id } },
        data: { isDefault: false },
      });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (subject !== undefined) updateData.subject = subject;
    if (body !== undefined) updateData.body = body;
    if (isDefault !== undefined) updateData.isDefault = isDefault;
    if (reminderSlot !== undefined) updateData.reminderSlot = reminderSlot || null;

    const template = await prisma.emailTemplate.update({
      where: { id: req.params.id },
      data: updateData,
    });

    res.json({ success: true, data: template });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/templates/:id
const deleteTemplate = async (req, res, next) => {
  try {
    const existing = await prisma.emailTemplate.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }

    await prisma.emailTemplate.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getDefaultTemplates,
};
