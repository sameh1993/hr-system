const db = require('../config/db');

class Attendance {
  static async getByMonth(year, month, departmentId = null) {
    let sql = `SELECT * FROM v_attendance_summary WHERE YEAR(attendance_date)=? AND MONTH(attendance_date)=?`;
    const params = [year, month];
    if (departmentId) { sql += ` AND department_id=?`; params.push(departmentId); }
    sql += ` ORDER BY attendance_date DESC, employee_name`;
    const [rows] = await db.query(sql, params);
    return rows;
  }

  static async getByEmployee(employeeId, year, month) {
    const [rows] = await db.query(
      `SELECT * FROM attendance WHERE employee_id=? AND YEAR(attendance_date)=? AND MONTH(attendance_date)=? ORDER BY attendance_date`,
      [employeeId, year, month]);
    return rows;
  }

  static async getToday() {
    const [rows] = await db.query(`SELECT * FROM v_attendance_summary WHERE attendance_date = CURDATE() ORDER BY employee_name`);
    return rows;
  }

  static async upsert(data) {
    const sql = `INSERT INTO attendance (employee_id, attendance_date, check_in, check_out, status, late_minutes, overtime_hours, notes)
      VALUES (?,?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE check_in=VALUES(check_in), check_out=VALUES(check_out),
      status=VALUES(status), late_minutes=VALUES(late_minutes), overtime_hours=VALUES(overtime_hours), notes=VALUES(notes)`;
    await db.query(sql, [
      data.employee_id, data.attendance_date, data.check_in || null, data.check_out || null,
      data.status || 'present', data.late_minutes || 0, data.overtime_hours || 0, data.notes || null
    ]);
  }

  static async delete(id) {
    await db.query(`DELETE FROM attendance WHERE id=?`, [id]);
  }

  static async getMonthSummary(employeeId, year, month) {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as total_days,
        SUM(status='present') as present_days,
        SUM(status='absent') as absent_days,
        SUM(status='late') as late_days,
        SUM(status='half_day') as half_days,
        COALESCE(SUM(late_minutes),0) as total_late_minutes,
        COALESCE(SUM(overtime_hours),0) as total_overtime
      FROM attendance WHERE employee_id=? AND YEAR(attendance_date)=? AND MONTH(attendance_date)=?`,
      [employeeId, year, month]);
    return rows[0];
  }

  static async getDashboardStats() {
    const [rows] = await db.query(`
      SELECT 
        SUM(status='present') as present,
        SUM(status='absent') as absent,
        SUM(status='late') as late,
        COUNT(*) as total
      FROM attendance WHERE attendance_date = CURDATE()`);
    return rows[0];
  }
}

module.exports = Attendance;
