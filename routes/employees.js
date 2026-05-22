const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/employeeController');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../public/uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } });

router.get('/', ctrl.index);
router.get('/new', ctrl.new);
router.post('/', upload.single('photo'), ctrl.create);
router.get('/:id', ctrl.show);
router.get('/:id/edit', ctrl.edit);
router.put('/:id', upload.single('photo'), ctrl.update);
router.delete('/:id', ctrl.delete);
module.exports = router;
