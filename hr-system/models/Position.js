const db = require('../config/db');

class Position {
  static async getAll() {
    const [rows] = await db.query(`
      SELECT p.*, d.name AS department_name, COUNT(e.id) AS employee_count
      FROM positions p
      LEFT JOIN departments d ON p.department_id = d.id
      LEFT JOIN employees e ON p.id = e.position_id AND e.status = 'active'
      GROUP BY p.id
      ORDER BY d.name, p.title`);
    return rows;
  }

  static async getById(id) {
    const [rows] = await db.query(`
      SELECT p.*, d.name AS department_name
      FROM positions p LEFT JOIN departments d ON p.department_id = d.id
      WHERE p.id = ?`, [id]);
    return rows[0];
  }

  static async getByDepartment(deptId) {
    const [rows] = await db.query(
      `SELECT * FROM positions WHERE department_id = ? ORDER BY title`, [deptId]);
    return rows;
  }

  static async create(data) {
    const [result] = await db.query(
      `INSERT INTO positions (title, department_id, min_salary, max_salary, description) VALUES (?,?,?,?,?)`,
      [data.title, data.department_id || null, data.min_salary || 0, data.max_salary || 0, data.description || null]);
    return result.insertId;
  }

  static async update(id, data) {
    await db.query(
      `UPDATE positions SET title=?, department_id=?, min_salary=?, max_salary=?, description=? WHERE id=?`,
      [data.title, data.department_id || null, data.min_salary || 0, data.max_salary || 0, data.description || null, id]);
  }

  static async delete(id) {
    await db.query(`DELETE FROM positions WHERE id = ?`, [id]);
  }
}

module.exports = Position;
