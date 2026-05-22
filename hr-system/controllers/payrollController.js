const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Department = require('../models/Department');

exports.index = async (req, res) => {
  try {
    const now = new Date();
    const filters = {
      year: req.query.year || now.getFullYear(),
      month: req.query.month || (now.getMonth() + 1),
      status: req.query.status || ''
    };
    const records = await Payroll.getAll(filters);
    const summary = await Payroll.getMonthlySummary(filters.year, filters.month);
    res.render('payroll/index', { title: 'مسير الرواتب', records, filters, summary });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل مسير الرواتب'); res.redirect('/');
  }
};

exports.generate = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.body.month) || (now.getMonth() + 1);
    const year = parseInt(req.body.year) || now.getFullYear();

    const employees = await Employee.getAll({ status: 'active' });
    let generated = 0;

    for (const emp of employees) {
      const allowances = await Employee.getAllowances(emp.id);
      const allowanceMap = {};
      allowances.forEach(a => { allowanceMap[a.allowance_type] = parseFloat(a.amount); });

      const attSummary = await Attendance.getMonthSummary(emp.id, year, month);

      const calc = Payroll.calcPayroll(emp, {
        housing: allowanceMap.housing || 0,
        transportation: allowanceMap.transportation || 0,
        meal: allowanceMap.meal || 0,
        other: (allowanceMap.phone || 0) + (allowanceMap.medical || 0) + (allowanceMap.other || 0)
      }, attSummary);

      await Payroll.create({
        employee_id: emp.id,
        payroll_month: month,
        payroll_year: year,
        ...calc,
        status: 'draft'
      });
      generated++;
    }

    req.flash('success', `تم توليد مسير رواتب ${generated} موظف لشهر ${month}/${year}`);
    res.redirect(`/payroll?month=${month}&year=${year}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في توليد المسير: ' + err.message);
    res.redirect('/payroll');
  }
};

exports.show = async (req, res) => {
  try {
    const record = await Payroll.getById(req.params.id);
    if (!record) { req.flash('error', 'السجل غير موجود'); return res.redirect('/payroll'); }
    res.render('payroll/show', { title: 'تفاصيل الراتب', record });
  } catch (err) { req.flash('error', 'خطأ'); res.redirect('/payroll'); }
};

exports.approve = async (req, res) => {
  try {
    await Payroll.approve(req.params.id);
    req.flash('success', 'تمت الموافقة على الراتب');
  } catch (err) { req.flash('error', 'خطأ في الموافقة'); }
  res.redirect('/payroll');
};

exports.markPaid = async (req, res) => {
  try {
    await Payroll.markPaid(req.params.id, req.body.payment_date);
    req.flash('success', 'تم تسجيل صرف الراتب');
  } catch (err) { req.flash('error', 'خطأ'); }
  res.redirect('/payroll');
};

exports.delete = async (req, res) => {
  try {
    await Payroll.delete(req.params.id);
    req.flash('success', 'تم الحذف');
  } catch (err) { req.flash('error', 'خطأ في الحذف'); }
  res.redirect('/payroll');
};

exports.approveAll = async (req, res) => {
  try {
    const { month, year } = req.body;
    const db = require('../config/db');
    await db.query(`UPDATE payroll SET status='approved' WHERE payroll_month=? AND payroll_year=? AND status='draft'`, [month, year]);
    req.flash('success', 'تمت الموافقة على مسير الرواتب بالكامل');
  } catch (err) { req.flash('error', 'خطأ'); }
  res.redirect(`/payroll?month=${req.body.month}&year=${req.body.year}`);
};
