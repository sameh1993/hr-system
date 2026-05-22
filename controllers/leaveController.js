const Leave = require('../models/Leave');
const Employee = require('../models/Employee');

exports.index = async (req, res) => {
  try {
    const filters = {
      status: req.query.status || '',
      year: req.query.year || new Date().getFullYear()
    };
    const requests = await Leave.getAll(filters);
    const pendingCount = await Leave.getPendingCount();
    res.render('leaves/index', { title: 'طلبات الإجازات', requests, filters, pendingCount });
  } catch (err) {
    req.flash('error', 'خطأ في تحميل البيانات'); res.redirect('/');
  }
};

exports.newRequest = async (req, res) => {
  try {
    const employees = await Employee.getAll({ status: 'active' });
    const leaveTypes = await Leave.getTypes();
    res.render('leaves/form', { title: 'طلب إجازة جديد', employees, leaveTypes, request: null });
  } catch (err) { req.flash('error', 'خطأ'); res.redirect('/leaves'); }
};

exports.create = async (req, res) => {
  try {
    const data = req.body;
    // حساب عدد الأيام
    const start = new Date(data.start_date);
    const end = new Date(data.end_date);
    data.days_count = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    await Leave.create(data);
    req.flash('success', 'تم تقديم طلب الإجازة بنجاح');
    res.redirect('/leaves');
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تقديم الطلب: ' + err.message);
    res.redirect('/leaves/new');
  }
};

exports.approve = async (req, res) => {
  try {
    await Leave.approve(req.params.id, req.session.user.employee_id || 1);
    req.flash('success', 'تمت الموافقة على الإجازة');
  } catch (err) { req.flash('error', 'خطأ في الموافقة'); }
  res.redirect('/leaves');
};

exports.reject = async (req, res) => {
  try {
    await Leave.reject(req.params.id, req.session.user.employee_id || 1, req.body.rejection_reason);
    req.flash('success', 'تم رفض طلب الإجازة');
  } catch (err) { req.flash('error', 'خطأ في الرفض'); }
  res.redirect('/leaves');
};

exports.cancel = async (req, res) => {
  try {
    await Leave.cancel(req.params.id);
    req.flash('success', 'تم إلغاء طلب الإجازة');
  } catch (err) { req.flash('error', 'خطأ في الإلغاء'); }
  res.redirect('/leaves');
};

exports.balance = async (req, res) => {
  try {
    const employees = await Employee.getAll({ status: 'active' });
    const employeeId = req.query.employee_id || (employees[0] && employees[0].id);
    const year = req.query.year || new Date().getFullYear();
    let balance = [];
    if (employeeId) {
      await Leave.initBalance(employeeId, year);
      balance = await Leave.getBalance(employeeId, year);
    }
    const employee = employees.find(e => e.id == employeeId);
    res.render('leaves/balance', { title: 'رصيد الإجازات', employees, balance, employee, year, employeeId });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ'); res.redirect('/leaves');
  }
};
