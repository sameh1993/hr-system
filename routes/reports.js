const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', (req, res) => {
  res.render('reports/index', { title: 'التقارير' });
});

router.get('/payroll', async (req, res) => {
  const year = req.query.year || new Date().getFullYear();
  const [rows] = await db.query(`
    SELECT payroll_month,
      SUM(gross_salary) as total_gross,
      SUM(net_salary) as total_net,
      SUM(income_tax) as total_tax,
      SUM(social_insurance_employee) as total_si,
      COUNT(*) as employee_count
    FROM payroll WHERE payroll_year=? GROUP BY payroll_month ORDER BY payroll_month`, [year]);
  res.render('reports/payroll', { title: 'تقرير الرواتب السنوي', rows, year });
});

router.get('/employees', async (req, res) => {
  const [byDept] = await db.query(`
    SELECT d.name as dept, COUNT(e.id) as count, AVG(e.base_salary) as avg_salary
    FROM employees e LEFT JOIN departments d ON e.department_id=d.id
    WHERE e.status='active' GROUP BY d.id, d.name ORDER BY count DESC`);
  const [byType] = await db.query(`
    SELECT employment_type, COUNT(*) as count FROM employees WHERE status='active' GROUP BY employment_type`);
  const [byGender] = await db.query(`
    SELECT gender, COUNT(*) as count FROM employees WHERE status='active' GROUP BY gender`);
  res.render('reports/employees', { title: 'تقرير الموظفين', byDept, byType, byGender });
});

router.get('/attendance', async (req, res) => {
  const year = req.query.year || new Date().getFullYear();
  const month = req.query.month || (new Date().getMonth() + 1);
  const [rows] = await db.query(`
    SELECT CONCAT(e.first_name,' ',e.last_name) as name, e.employee_code,
      d.name as dept,
      SUM(a.status='present') as present,
      SUM(a.status='absent') as absent,
      SUM(a.status='late') as late,
      SUM(a.overtime_hours) as overtime
    FROM employees e
    LEFT JOIN attendance a ON e.id=a.employee_id AND YEAR(a.attendance_date)=? AND MONTH(a.attendance_date)=?
    LEFT JOIN departments d ON e.department_id=d.id
    WHERE e.status='active'
    GROUP BY e.id ORDER BY absent DESC`, [year, month]);
  res.render('reports/attendance', { title: 'تقرير الحضور', rows, year, month });
});

module.exports = router;
