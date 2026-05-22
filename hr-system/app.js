const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ========================
// View Engine
// ========================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout/main');

// ========================
// Middleware
// ========================
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// Sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'hr_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

app.use(flash());

// Global variables
app.use((req, res, next) => {
  res.locals.success_msg = req.flash('success');
  res.locals.error_msg = req.flash('error');
  res.locals.warning_msg = req.flash('warning');
  res.locals.user = req.session.user || null;
  res.locals.currentPath = req.path;
  next();
});

// Auth middleware
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    req.flash('error', 'يجب تسجيل الدخول أولاً');
    return res.redirect('/auth/login');
  }
  next();
};

// ========================
// Routes
// ========================
app.use('/auth', require('./routes/auth'));
app.use('/', requireAuth, require('./routes/index'));
app.use('/employees', requireAuth, require('./routes/employees'));
app.use('/departments', requireAuth, require('./routes/departments'));
app.use('/positions', requireAuth, require('./routes/positions'));
app.use('/attendance', requireAuth, require('./routes/attendance'));
app.use('/leaves', requireAuth, require('./routes/leaves'));
app.use('/payroll', requireAuth, require('./routes/payroll'));
app.use('/reports', requireAuth, require('./routes/reports'));

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'الصفحة غير موجودة', layout: 'layout/main' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', { title: 'خطأ في الخادم', error: err.message, layout: 'layout/main' });
});

app.listen(PORT, () => {
  console.log(`🚀 نظام HR يعمل على: http://localhost:${PORT}`);
});

module.exports = app;
