const db = require('../config/db');

class Payroll {
  // ==============================
  // حساب التأمين الاجتماعي المصري (قانون 148/2019)
  // ==============================
  static calcSocialInsurance(grossSalary) {
    // الحد الأدنى للأجر المؤمن عليه: 1700 جنيه
    // الحد الأقصى: 11600 جنيه (يتغير سنوياً)
    const minInsurable = 1700;
    const maxInsurable = 11600;
    const insurable = Math.min(Math.max(grossSalary, minInsurable), maxInsurable);
    const employeeShare = +(insurable * 0.11).toFixed(2);   // 11% على الموظف
    const employerShare = +(insurable * 0.1875).toFixed(2); // 18.75% على صاحب العمل
    return { employeeShare, employerShare, insurable };
  }

  // ==============================
  // حساب ضريبة الدخل المصرية 2024
  // ==============================
  static calcIncomeTax(annualTaxable) {
    // الإعفاء الشخصي السنوي: 15000 جنيه
    const personalExemption = 15000;
    const taxable = Math.max(0, annualTaxable - personalExemption);

    let tax = 0;
    // الشرائح الضريبية
    const brackets = [
      { limit: 40000,  rate: 0 },
      { limit: 55000,  rate: 0.10 },
      { limit: 70000,  rate: 0.15 },
      { limit: 200000, rate: 0.20 },
      { limit: 400000, rate: 0.225 },
      { limit: Infinity, rate: 0.275 }
    ];

    let remaining = taxable;
    let prevLimit = 0;
    for (const bracket of brackets) {
      if (remaining <= 0) break;
      const chunk = Math.min(remaining, bracket.limit - prevLimit);
      tax += chunk * bracket.rate;
      remaining -= chunk;
      prevLimit = bracket.limit;
    }
    return +(tax / 12).toFixed(2); // ضريبة شهرية
  }

  // ==============================
  // حساب الراتب الكامل
  // ==============================
  static calcPayroll(employee, allowances = {}, attendance = {}) {
    const baseSalary = +employee.base_salary;
    const housingAllowance = +(allowances.housing || 0);
    const transportAllowance = +(allowances.transportation || 0);
    const mealAllowance = +(allowances.meal || 0);
    const otherAllowances = +(allowances.other || 0);

    // أجر أضافي
    const dailyRate = baseSalary / 30;
    const hourlyRate = dailyRate / 8;
    const overtimeHours = +(attendance.overtime_hours || 0);
    const overtimePay = +(overtimeHours * hourlyRate * 1.35).toFixed(2); // 135% للأوفر تايم

    // الإجمالي
    const grossSalary = +(baseSalary + housingAllowance + transportAllowance + mealAllowance + otherAllowances + overtimePay).toFixed(2);

    // خصم الغياب والتأخير
    const absenceDays = +(attendance.absent_days || 0);
    const lateMinutes = +(attendance.total_late_minutes || 0);
    const absenceDeduction = +(absenceDays * dailyRate).toFixed(2);
    const lateDeduction = +(Math.floor(lateMinutes / 60) * (hourlyRate * 0.5)).toFixed(2);

    // التأمينات الاجتماعية
    const { employeeShare: socialInsEmployee, employerShare: socialInsEmployer } = Payroll.calcSocialInsurance(grossSalary);

    // الوعاء الضريبي = الإجمالي - التأمينات
    const monthlyTaxable = grossSalary - socialInsEmployee;
    const annualTaxable = monthlyTaxable * 12;
    const incomeTax = Payroll.calcIncomeTax(annualTaxable);

    // صافي الراتب
    const netSalary = +(grossSalary - absenceDeduction - lateDeduction - socialInsEmployee - incomeTax).toFixed(2);

    return {
      base_salary: baseSalary,
      housing_allowance: housingAllowance,
      transportation_allowance: transportAllowance,
      meal_allowance: mealAllowance,
      other_allowances: otherAllowances,
      overtime_pay: overtimePay,
      overtime_hours: overtimeHours,
      gross_salary: grossSalary,
      absence_deduction: absenceDeduction,
      late_deduction: lateDeduction,
      social_insurance_employee: socialInsEmployee,
      social_insurance_employer: socialInsEmployer,
      taxable_income: monthlyTaxable,
      income_tax: incomeTax,
      net_salary: Math.max(0, netSalary)
    };
  }

  static async getAll(filters = {}) {
    let sql = `SELECT * FROM v_payroll_summary WHERE 1=1`;
    const params = [];
    if (filters.year) { sql += ` AND payroll_year=?`; params.push(filters.year); }
    if (filters.month) { sql += ` AND payroll_month=?`; params.push(filters.month); }
    if (filters.status) { sql += ` AND status=?`; params.push(filters.status); }
    sql += ` ORDER BY payroll_year DESC, payroll_month DESC, employee_name`;
    const [rows] = await db.query(sql, params);
    return rows;
  }

  static async getById(id) {
    const [rows] = await db.query(`SELECT * FROM v_payroll_summary WHERE id=?`, [id]);
    return rows[0];
  }

  static async getByEmployee(employeeId) {
    const [rows] = await db.query(
      `SELECT * FROM v_payroll_summary WHERE employee_id=? ORDER BY payroll_year DESC, payroll_month DESC`,
      [employeeId]);
    return rows;
  }

  static async create(data) {
    const sql = `INSERT INTO payroll (employee_id, payroll_month, payroll_year,
      base_salary, housing_allowance, transportation_allowance, meal_allowance, other_allowances,
      overtime_pay, overtime_hours, gross_salary,
      absence_deduction, late_deduction, other_deductions,
      social_insurance_employee, social_insurance_employer,
      taxable_income, income_tax, net_salary,
      payment_method, status, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE
      base_salary=VALUES(base_salary), gross_salary=VALUES(gross_salary),
      net_salary=VALUES(net_salary), status=VALUES(status)`;
    const [result] = await db.query(sql, [
      data.employee_id, data.payroll_month, data.payroll_year,
      data.base_salary, data.housing_allowance, data.transportation_allowance,
      data.meal_allowance, data.other_allowances, data.overtime_pay, data.overtime_hours,
      data.gross_salary, data.absence_deduction, data.late_deduction, data.other_deductions || 0,
      data.social_insurance_employee, data.social_insurance_employer,
      data.taxable_income, data.income_tax, data.net_salary,
      data.payment_method || 'bank_transfer', data.status || 'draft', data.notes || null
    ]);
    return result.insertId;
  }

  static async approve(id) {
    await db.query(`UPDATE payroll SET status='approved' WHERE id=?`, [id]);
  }

  static async markPaid(id, paymentDate) {
    await db.query(`UPDATE payroll SET status='paid', payment_date=? WHERE id=?`, [paymentDate || new Date(), id]);
  }

  static async delete(id) {
    await db.query(`DELETE FROM payroll WHERE id=?`, [id]);
  }

  static async getMonthlySummary(year, month) {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as employee_count,
        SUM(gross_salary) as total_gross,
        SUM(social_insurance_employee) as total_si_employee,
        SUM(social_insurance_employer) as total_si_employer,
        SUM(income_tax) as total_tax,
        SUM(net_salary) as total_net
      FROM payroll WHERE payroll_year=? AND payroll_month=?`, [year, month]);
    return rows[0];
  }
}

module.exports = Payroll;
