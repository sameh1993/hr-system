// routes/index.js
const express = require('express');
const router = express.Router();
const dash = require('../controllers/dashboardController');
router.get('/', dash.dashboard);
module.exports = router;
