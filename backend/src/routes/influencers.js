const express = require('express');
const router = express.Router();
const {
  getInfluencers,
  getInfluencer,
  createInfluencer,
  updateInfluencer,
  deleteInfluencer,
  getStats,
} = require('../controllers/influencerController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/stats/summary', getStats);
router.get('/', getInfluencers);
router.post('/', createInfluencer);
router.get('/:id', getInfluencer);
router.put('/:id', updateInfluencer);
router.delete('/:id', deleteInfluencer);

module.exports = router;
