const db = require('../config/db');

class Department {
  static async getAll() {
    const [rows] = await db.query(`
      SELECT d.*, 
             CONCAT(m.first_name,' ',m.last_name) AS manager_name,
             COUNT(e.id) AS employee_count
      FROM departments d
      LEFT JOIN employees m ON d.manager_id = m.id
      LEFT JOIN employees e ON d.id = e.department_id AND e.status = 'active'
      GROUP BY d.id
      ORDER BY d.name`);
    return rows;
  }

  static async getById(id) {
    const [rows] = await db.query(`
      SELECT d.*, CONCAT(m.first_name,' ',m.last_name) AS manager_name
      FROM departments d
      LEFT JOIN employees m ON d.manager_id = m.id
      WHERE d.id = ?`, [id]);
    return rows[0];
  }

  static async create(data) {
    const [result] = await db.query(
      `INSERT INTO departments (name, description, manager_id) VALUES (?, ?, ?)`,
      [data.name, data.description || null, data.manager_id || null]);
    return result.insertId;
  }

  static async update(id, data) {
    await db.query(
      `UPDATE departments SET name=?, description=?, manager_id=? WHERE id=?`,
      [data.name, data.description || null, data.manager_id || null, id]);
  }

  static async delete(id) {
    await db.query(`DELETE FROM departments WHERE id = ?`, [id]);
  }

  static async getEmployees(id) {
    const [rows] = await db.query(
      `SELECT * FROM v_employees_full WHERE department_id = ?`, [id]);
    return rows;
  }
}

module.exports = Department;
