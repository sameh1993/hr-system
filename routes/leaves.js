// routes/leaves.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/leaveController');
router.get('/', ctrl.index);
router.get('/new', ctrl.newRequest);
router.post('/', ctrl.create);
router.get('/balance', ctrl.balance);
router.post('/:id/approve', ctrl.approve);
router.post('/:id/reject', ctrl.reject);
router.post('/:id/cancel', ctrl.cancel);
module.exports = router;
