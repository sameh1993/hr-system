const db = require('../config/db');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const Payroll = require('../models/Payroll');

// ========================
// Dashboard Controller
// ========================
exports.dashboard = async (req, res) => {
  try {
    const empStats = await Employee.getStats();
    const pendingLeaves = await Leave.getPendingCount();
    const todayAttendance = await Attendance.getDashboardStats();

    // إجمالي الرواتب هذا الشهر
    const now = new Date();
    const payrollSummary = await Payroll.getMonthlySummary(now.getFullYear(), now.getMonth() + 1);

    // آخر 5 موظفين
    const recentEmployees = (await Employee.getAll()).slice(0, 5);

    res.render('dashboard/index', {
      title: 'لوحة التحكم',
      empStats,
      pendingLeaves,
      todayAttendance,
      payrollSummary,
      recentEmployees,
      currentMonth: now.getMonth() + 1,
      currentYear: now.getFullYear()
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'حدث خطأ في تحميل البيانات');
    res.render('dashboard/index', { title: 'لوحة التحكم', empStats: {}, pendingLeaves: 0, todayAttendance: {}, payrollSummary: {}, recentEmployees: [] });
  }
};
