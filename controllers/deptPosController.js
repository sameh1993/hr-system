// ========================
// Department Controller
// ========================
const Department = require('../models/Department');
const Employee = require('../models/Employee');

exports.deptIndex = async (req, res) => {
  try {
    const departments = await Department.getAll();
    res.render('departments/index', { title: 'الأقسام', departments });
  } catch (err) { req.flash('error', 'خطأ'); res.redirect('/'); }
};

exports.deptNew = async (req, res) => {
  const managers = await Employee.getAll({ status: 'active' });
  res.render('departments/form', { title: 'قسم جديد', dept: null, managers });
};

exports.deptCreate = async (req, res) => {
  try {
    await Department.create(req.body);
    req.flash('success', 'تم إضافة القسم بنجاح');
    res.redirect('/departments');
  } catch (err) { req.flash('error', err.message); res.redirect('/departments/new'); }
};

exports.deptEdit = async (req, res) => {
  const dept = await Department.getById(req.params.id);
  const managers = await Employee.getAll({ status: 'active' });
  res.render('departments/form', { title: 'تعديل القسم', dept, managers });
};

exports.deptUpdate = async (req, res) => {
  try {
    await Department.update(req.params.id, req.body);
    req.flash('success', 'تم تحديث القسم بنجاح');
    res.redirect('/departments');
  } catch (err) { req.flash('error', err.message); res.redirect('/departments'); }
};

exports.deptDelete = async (req, res) => {
  try {
    await Department.delete(req.params.id);
    req.flash('success', 'تم حذف القسم');
  } catch (err) { req.flash('error', 'لا يمكن حذف القسم لوجود موظفين مرتبطين'); }
  res.redirect('/departments');
};

// ========================
// Position Controller
// ========================
const Position = require('../models/Position');

exports.posIndex = async (req, res) => {
  const positions = await Position.getAll();
  const departments = await Department.getAll();
  res.render('positions/index', { title: 'المسميات الوظيفية', positions, departments });
};

exports.posNew = async (req, res) => {
  const departments = await Department.getAll();
  res.render('positions/form', { title: 'مسمى وظيفي جديد', position: null, departments });
};

exports.posCreate = async (req, res) => {
  try {
    await Position.create(req.body);
    req.flash('success', 'تم إضافة المسمى الوظيفي');
    res.redirect('/positions');
  } catch (err) { req.flash('error', err.message); res.redirect('/positions/new'); }
};

exports.posEdit = async (req, res) => {
  const position = await Position.getById(req.params.id);
  const departments = await Department.getAll();
  res.render('positions/form', { title: 'تعديل المسمى الوظيفي', position, departments });
};

exports.posUpdate = async (req, res) => {
  try {
    await Position.update(req.params.id, req.body);
    req.flash('success', 'تم تحديث المسمى الوظيفي');
    res.redirect('/positions');
  } catch (err) { req.flash('error', err.message); res.redirect('/positions'); }
};

exports.posDelete = async (req, res) => {
  try { await Position.delete(req.params.id); req.flash('success', 'تم الحذف'); }
  catch (err) { req.flash('error', 'لا يمكن الحذف'); }
  res.redirect('/positions');
};
