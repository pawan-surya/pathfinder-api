// routes/recommend.routes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const aiCtrl  = require('../controllers/ai.controller');

router.get('/', protect, aiCtrl.getRecommendations);
module.exports = router;
