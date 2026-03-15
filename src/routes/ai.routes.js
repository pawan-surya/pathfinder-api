// routes/ai.routes.js
const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/ai.controller');
const { protect, optionalAuth } = require('../middleware/auth');

router.get ('/provider',  ctrl.getProvider);          // Check active provider
router.post('/chat',      optionalAuth, ctrl.chat);
router.post('/problem',   protect, ctrl.analyzeProblem);
router.post('/business',  protect, ctrl.analyzeBusiness);
router.post('/travel',    optionalAuth, ctrl.travelGuide);
router.post('/advertise', protect, ctrl.adStrategy);
router.post('/hub',       optionalAuth, ctrl.findResources);
router.post('/recommend', protect, ctrl.getRecommendations);

module.exports = router;
