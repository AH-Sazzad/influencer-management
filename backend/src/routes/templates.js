const express = require('express');
const router = express.Router();
const {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getDefaultTemplates,
} = require('../controllers/emailTemplateController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/defaults', getDefaultTemplates);
router.get('/', getTemplates);
router.post('/', createTemplate);
router.get('/:id', getTemplate);
router.put('/:id', updateTemplate);
router.delete('/:id', deleteTemplate);

module.exports = router;
