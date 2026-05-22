const db = require('../config/db');

class Employee {
  // الحصول على كل الموظفين مع بياناتهم
  static async getAll(filters = {}) {
    let sql = `SELECT * FROM v_employees_full WHERE 1=1`;
    const params = [];

    if (filters.department_id) {
      sql += ` AND department_id = ?`;
      params.push(filters.department_id);
    }
    if (filters.status) {
      sql += ` AND status = ?`;
      params.push(filters.status);
    }
    if (filters.search) {
      sql += ` AND (full_name LIKE ? OR employee_code LIKE ? OR email LIKE ?)`;
      params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
    }

    sql += ` ORDER BY id DESC`;
    const [rows] = await db.query(sql, params);
    return rows;
  }

  static async getById(id) {
    const [rows] = await db.query(`SELECT * FROM v_employees_full WHERE id = ?`, [id]);
    return rows[0];
  }

  static async getRawById(id) {
    const [rows] = await db.query(`SELECT * FROM employees WHERE id = ?`, [id]);
    return rows[0];
  }

  static async create(data) {
    const sql = `INSERT INTO employees 
      (employee_code, first_name, last_name, national_id, gender, birth_date, hire_date,
       department_id, position_id, manager_id, employment_type, base_salary, email, phone, address, bank_account, bank_name, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const [result] = await db.query(sql, [
      data.employee_code, data.first_name, data.last_name, data.national_id,
      data.gender, data.birth_date || null, data.hire_date,
      data.department_id || null, data.position_id || null, data.manager_id || null,
      data.employment_type || 'full_time', data.base_salary,
      data.email || null, data.phone || null, data.address || null,
      data.bank_account || null, data.bank_name || null, data.notes || null
    ]);
    return result.insertId;
  }

  static async update(id, data) {
    const sql = `UPDATE employees SET
      first_name=?, last_name=?, national_id=?, gender=?, birth_date=?, hire_date=?,
      department_id=?, position_id=?, manager_id=?, employment_type=?, status=?,
      base_salary=?, email=?, phone=?, address=?, bank_account=?, bank_name=?, notes=?
      WHERE id=?`;
    await db.query(sql, [
      data.first_name, data.last_name, data.national_id,
      data.gender, data.birth_date || null, data.hire_date,
      data.department_id || null, data.position_id || null, data.manager_id || null,
      data.employment_type, data.status, data.base_salary,
      data.email || null, data.phone || null, data.address || null,
      data.bank_account || null, data.bank_name || null, data.notes || null, id
    ]);
  }

  static async updatePhoto(id, photo) {
    await db.query(`UPDATE employees SET photo = ? WHERE id = ?`, [photo, id]);
  }

  static async delete(id) {
    await db.query(`DELETE FROM employees WHERE id = ?`, [id]);
  }

  static async generateCode() {
    const [rows] = await db.query(`SELECT employee_code FROM employees ORDER BY id DESC LIMIT 1`);
    if (rows.length === 0) return 'EMP-0001';
    const lastCode = rows[0].employee_code;
    const num = parseInt(lastCode.split('-')[1]) + 1;
    return `EMP-${String(num).padStart(4, '0')}`;
  }

  static async getStats() {
    const [total] = await db.query(`SELECT COUNT(*) as count FROM employees WHERE status = 'active'`);
    const [byDept] = await db.query(`
      SELECT d.name, COUNT(e.id) as count 
      FROM departments d
      LEFT JOIN employees e ON d.id = e.department_id AND e.status = 'active'
      GROUP BY d.id, d.name ORDER BY count DESC`);
    const [byGender] = await db.query(`
      SELECT gender, COUNT(*) as count FROM employees WHERE status = 'active' GROUP BY gender`);
    const [newHires] = await db.query(`
      SELECT COUNT(*) as count FROM employees 
      WHERE MONTH(hire_date) = MONTH(CURDATE()) AND YEAR(hire_date) = YEAR(CURDATE())`);
    return { total: total[0].count, byDept, byGender, newHires: newHires[0].count };
  }

  static async getAllowances(employeeId) {
    const [rows] = await db.query(
      `SELECT * FROM employee_allowances WHERE employee_id = ?`, [employeeId]);
    return rows;
  }

  static async saveAllowances(employeeId, allowances) {
    await db.query(`DELETE FROM employee_allowances WHERE employee_id = ?`, [employeeId]);
    if (allowances && allowances.length > 0) {
      const values = allowances
        .filter(a => a.amount > 0)
        .map(a => [employeeId, a.allowance_type, a.amount, a.description || null]);
      if (values.length > 0) {
        await db.query(
          `INSERT INTO employee_allowances (employee_id, allowance_type, amount, description) VALUES ?`,
          [values]);
      }
    }
  }
}

module.exports = Employee;
