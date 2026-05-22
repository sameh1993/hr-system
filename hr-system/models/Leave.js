const db = require('../config/db');

class Leave {
  static async getAll(filters = {}) {
    let sql = `SELECT lr.*, lt.name as leave_type_name, lt.paid,
      CONCAT(e.first_name,' ',e.last_name) as employee_name, e.employee_code,
      d.name as department_name,
      CONCAT(a.first_name,' ',a.last_name) as approver_name
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN leave_types lt ON lr.leave_type_id = lt.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employees a ON lr.approved_by = a.id
      WHERE 1=1`;
    const params = [];
    if (filters.status) { sql += ` AND lr.status=?`; params.push(filters.status); }
    if (filters.employee_id) { sql += ` AND lr.employee_id=?`; params.push(filters.employee_id); }
    if (filters.year) { sql += ` AND YEAR(lr.start_date)=?`; params.push(filters.year); }
    sql += ` ORDER BY lr.created_at DESC`;
    const [rows] = await db.query(sql, params);
    return rows;
  }

  static async getById(id) {
    const [rows] = await db.query(`
      SELECT lr.*, lt.name as leave_type_name, lt.paid,
        CONCAT(e.first_name,' ',e.last_name) as employee_name,
        e.employee_code, d.name as department_name
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN leave_types lt ON lr.leave_type_id = lt.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE lr.id=?`, [id]);
    return rows[0];
  }

  static async create(data) {
    const [result] = await db.query(`
      INSERT INTO leave_requests (employee_id, leave_type_id, start_date, end_date, days_count, reason)
      VALUES (?,?,?,?,?,?)`,
      [data.employee_id, data.leave_type_id, data.start_date, data.end_date, data.days_count, data.reason || null]);
    return result.insertId;
  }

  static async approve(id, approverId) {
    await db.query(`UPDATE leave_requests SET status='approved', approved_by=?, approved_at=NOW() WHERE id=?`, [approverId, id]);
  }

  static async reject(id, approverId, reason) {
    await db.query(`UPDATE leave_requests SET status='rejected', approved_by=?, approved_at=NOW(), rejection_reason=? WHERE id=?`, [approverId, reason, id]);
  }

  static async cancel(id) {
    await db.query(`UPDATE leave_requests SET status='cancelled' WHERE id=?`, [id]);
  }

  static async getTypes() {
    const [rows] = await db.query(`SELECT * FROM leave_types ORDER BY name`);
    return rows;
  }

  static async getBalance(employeeId, year) {
    const [rows] = await db.query(`
      SELECT lb.*, lt.name as leave_type_name, lt.paid
      FROM leave_balance lb
      JOIN leave_types lt ON lb.leave_type_id = lt.id
      WHERE lb.employee_id=? AND lb.year=?`, [employeeId, year]);
    return rows;
  }

  static async initBalance(employeeId, year) {
    const [types] = await db.query(`SELECT * FROM leave_types WHERE days_per_year > 0`);
    for (const t of types) {
      await db.query(`
        INSERT IGNORE INTO leave_balance (employee_id, leave_type_id, year, total_days, used_days)
        VALUES (?,?,?,?,0)`, [employeeId, t.id, year, t.days_per_year]);
    }
  }

  static async getPendingCount() {
    const [rows] = await db.query(`SELECT COUNT(*) as count FROM leave_requests WHERE status='pending'`);
    return rows[0].count;
  }
}

module.exports = Leave;
