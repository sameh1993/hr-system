// routes/departments.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/deptPosController');
router.get('/', ctrl.deptIndex);
router.get('/new', ctrl.deptNew);
router.post('/', ctrl.deptCreate);
router.get('/:id/edit', ctrl.deptEdit);
router.put('/:id', ctrl.deptUpdate);
router.delete('/:id', ctrl.deptDelete);
module.exports = router;
