const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Position = require('../models/Position');
const Payroll = require('../models/Payroll');
const path = require('path');
const fs = require('fs');

const getFormData = async () => {
  const departments = await Department.getAll();
  const positions = await Position.getAll();
  const managers = await Employee.getAll({ status: 'active' });
  return { departments, positions, managers };
};

exports.index = async (req, res) => {
  try {
    const filters = {
      department_id: req.query.department_id || '',
      status: req.query.status || '',
      search: req.query.search || ''
    };
    const employees = await Employee.getAll(filters);
    const departments = await Department.getAll();
    res.render('employees/index', { title: 'الموظفون', employees, departments, filters });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل بيانات الموظفين');
    res.redirect('/');
  }
};

exports.show = async (req, res) => {
  try {
    const employee = await Employee.getById(req.params.id);
    if (!employee) { req.flash('error', 'الموظف غير موجود'); return res.redirect('/employees'); }
    const allowances = await Employee.getAllowances(req.params.id);
    const payrollHistory = await Payroll.getByEmployee(req.params.id);
    res.render('employees/show', { title: employee.full_name, employee, allowances, payrollHistory });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل بيانات الموظف');
    res.redirect('/employees');
  }
};

exports.new = async (req, res) => {
  try {
    const formData = await getFormData();
    const code = await Employee.generateCode();
    res.render('employees/form', { title: 'إضافة موظف جديد', employee: null, code, ...formData });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل النموذج');
    res.redirect('/employees');
  }
};

exports.create = async (req, res) => {
  try {
    const data = req.body;
    if (req.file) data.photo = req.file.filename;
    const id = await Employee.create(data);

    // حفظ البدلات
    if (data.allowance_type) {
      const allowances = [];
      const types = Array.isArray(data.allowance_type) ? data.allowance_type : [data.allowance_type];
      const amounts = Array.isArray(data.allowance_amount) ? data.allowance_amount : [data.allowance_amount];
      const descs = Array.isArray(data.allowance_desc) ? data.allowance_desc : [data.allowance_desc];
      types.forEach((t, i) => allowances.push({ allowance_type: t, amount: amounts[i] || 0, description: descs[i] || null }));
      await Employee.saveAllowances(id, allowances);
    }

    req.flash('success', 'تم إضافة الموظف بنجاح');
    res.redirect(`/employees/${id}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في إضافة الموظف: ' + err.message);
    res.redirect('/employees/new');
  }
};

exports.edit = async (req, res) => {
  try {
    const employee = await Employee.getRawById(req.params.id);
    if (!employee) { req.flash('error', 'الموظف غير موجود'); return res.redirect('/employees'); }
    const formData = await getFormData();
    const allowances = await Employee.getAllowances(req.params.id);
    res.render('employees/form', { title: 'تعديل بيانات الموظف', employee, allowances, code: employee.employee_code, ...formData });
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحميل النموذج');
    res.redirect('/employees');
  }
};

exports.update = async (req, res) => {
  try {
    const data = req.body;
    if (req.file) {
      const old = await Employee.getRawById(req.params.id);
      if (old.photo) {
        const oldPath = path.join(__dirname, '../public/uploads', old.photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      data.photo = req.file.filename;
      await Employee.updatePhoto(req.params.id, data.photo);
    }
    await Employee.update(req.params.id, data);

    // تحديث البدلات
    if (data.allowance_type) {
      const allowances = [];
      const types = Array.isArray(data.allowance_type) ? data.allowance_type : [data.allowance_type];
      const amounts = Array.isArray(data.allowance_amount) ? data.allowance_amount : [data.allowance_amount];
      const descs = Array.isArray(data.allowance_desc) ? data.allowance_desc : [data.allowance_desc];
      types.forEach((t, i) => allowances.push({ allowance_type: t, amount: amounts[i] || 0, description: descs[i] || null }));
      await Employee.saveAllowances(req.params.id, allowances);
    }

    req.flash('success', 'تم تحديث بيانات الموظف بنجاح');
    res.redirect(`/employees/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'خطأ في تحديث البيانات: ' + err.message);
    res.redirect(`/employees/${req.params.id}/edit`);
  }
};

exports.delete = async (req, res) => {
  try {
    await Employee.delete(req.params.id);
    req.flash('success', 'تم حذف الموظف بنجاح');
    res.redirect('/employees');
  } catch (err) {
    console.error(err);
    req.flash('error', 'لا يمكن حذف الموظف لوجود سجلات مرتبطة به');
    res.redirect('/employees');
  }
};
