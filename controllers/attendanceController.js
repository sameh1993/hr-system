const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Department = require('../models/Department');

exports.index = async (req, res) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year) || now.getFullYear();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);
    const departmentId = req.query.department_id || '';

    const records = await Attendance.getByMonth(year, month, departmentId || null);
    const departments = await Department.getAll();

    res.render('attendance/index', { title: 'الحضور والانصراف', records, departments, year, month, departmentId });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل سجلات الحضور');
    res.redirect('/');
  }
};

exports.newRecord = async (req, res) => {
  try {
    const employees = await Employee.getAll({ status: 'active' });
    const today = new Date().toISOString().split('T')[0];
    res.render('attendance/form', { title: 'تسجيل حضور', record: null, employees, today });
  } catch (err) {
    req.flash('error', 'خطأ'); res.redirect('/attendance');
  }
};

exports.save = async (req, res) => {
  try {
    await Attendance.upsert(req.body);
    req.flash('success', 'تم تسجيل الحضور بنجاح');
    res.redirect('/attendance');
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تسجيل الحضور: ' + err.message);
    res.redirect('/attendance/new');
  }
};

exports.bulkNew = async (req, res) => {
  try {
    const employees = await Employee.getAll({ status: 'active' });
    const today = new Date().toISOString().split('T')[0];
    res.render('attendance/bulk', { title: 'تسجيل حضور جماعي', employees, today });
  } catch (err) { req.flash('error', 'خطأ'); res.redirect('/attendance'); }
};

exports.bulkSave = async (req, res) => {
  try {
    const { attendance_date, employee_ids, statuses, check_ins, check_outs, late_minutes } = req.body;
    const ids = Array.isArray(employee_ids) ? employee_ids : [employee_ids];
    for (let i = 0; i < ids.length; i++) {
      await Attendance.upsert({
        employee_id: ids[i],
        attendance_date,
        check_in: check_ins?.[i] || null,
        check_out: check_outs?.[i] || null,
        status: statuses?.[i] || 'present',
        late_minutes: late_minutes?.[i] || 0
      });
    }
    req.flash('success', `تم تسجيل حضور ${ids.length} موظف`);
    res.redirect('/attendance');
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في الحفظ: ' + err.message);
    res.redirect('/attendance/bulk');
  }
};

exports.delete = async (req, res) => {
  try {
    await Attendance.delete(req.params.id);
    req.flash('success', 'تم الحذف');
  } catch (err) { req.flash('error', 'خطأ في الحذف'); }
  res.redirect('/attendance');
};
