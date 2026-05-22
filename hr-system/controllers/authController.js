const db = require('../config/db');
const bcrypt = require('bcryptjs');

exports.loginPage = (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('auth/login', { title: 'تسجيل الدخول', layout: 'layout/auth' });
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const [users] = await db.query(`SELECT * FROM users WHERE username=? AND is_active=1`, [username]);
    if (!users.length) {
      req.flash('error', 'اسم المستخدم أو كلمة المرور غير صحيحة');
      return res.redirect('/auth/login');
    }
    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      req.flash('error', 'اسم المستخدم أو كلمة المرور غير صحيحة');
      return res.redirect('/auth/login');
    }
    await db.query(`UPDATE users SET last_login=NOW() WHERE id=?`, [user.id]);
    req.session.user = { id: user.id, username: user.username, full_name: user.full_name, role: user.role, employee_id: user.employee_id };
    req.flash('success', `أهلاً ${user.full_name}`);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تسجيل الدخول');
    res.redirect('/auth/login');
  }
};

exports.logout = (req, res) => {
  req.session.destroy();
  res.redirect('/auth/login');
};
