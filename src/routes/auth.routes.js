// routes/auth.routes.js
const express = require('express');
const { body } = require('express-validator');
const router  = express.Router();
const ctrl    = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post('/register',
  [body('email').isEmail(), body('password').isLength({ min: 8 }), body('firstName').notEmpty(), body('lastName').notEmpty()],
  validate,
  ctrl.register
);
router.post('/login',
  [body('email').isEmail(), body('password').notEmpty()],
  validate,
  ctrl.login
);
router.post('/refresh',        ctrl.refresh);
router.post('/logout',         protect, ctrl.logout);
router.post('/forgot-password',[body('email').isEmail()], validate, ctrl.forgotPassword);
router.put('/reset-password/:token', [body('password').isLength({ min: 8 })], validate, ctrl.resetPassword);
router.get('/me',              protect, ctrl.getMe);

module.exports = router;
