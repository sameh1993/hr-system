-- =========================================
-- نظام إدارة الموارد البشرية - HR System
-- Schema Version 1.0
-- =========================================

CREATE DATABASE IF NOT EXISTS hr_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hr_system;

-- =====================
-- الأقسام - Departments
-- =====================
CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    manager_id INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ========================
-- المسميات الوظيفية - Positions
-- ========================
CREATE TABLE IF NOT EXISTS positions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    department_id INT,
    min_salary DECIMAL(12,2) DEFAULT 0,
    max_salary DECIMAL(12,2) DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- =======================
-- الموظفين - Employees
-- =======================
CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_code VARCHAR(20) UNIQUE NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    national_id VARCHAR(14) UNIQUE,
    gender ENUM('male','female') NOT NULL,
    birth_date DATE,
    hire_date DATE NOT NULL,
    department_id INT,
    position_id INT,
    manager_id INT DEFAULT NULL,
    employment_type ENUM('full_time','part_time','contract','intern') DEFAULT 'full_time',
    status ENUM('active','inactive','suspended','resigned','terminated') DEFAULT 'active',
    base_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20),
    address TEXT,
    photo VARCHAR(255),
    bank_account VARCHAR(50),
    bank_name VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE SET NULL,
    FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL
);

-- إضافة manager_id للأقسام بعد إنشاء جدول الموظفين
ALTER TABLE departments ADD CONSTRAINT fk_dept_manager FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL;

-- ==================================
-- بدلات الموظف - Employee Allowances
-- ==================================
CREATE TABLE IF NOT EXISTS employee_allowances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    allowance_type ENUM('housing','transportation','meal','phone','medical','performance','other') NOT NULL,
    amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    description VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- =================================
-- الحضور والانصراف - Attendance
-- =================================
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    check_in TIME,
    check_out TIME,
    status ENUM('present','absent','late','half_day','holiday','weekend') DEFAULT 'present',
    late_minutes INT DEFAULT 0,
    overtime_hours DECIMAL(4,2) DEFAULT 0,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_attendance (employee_id, attendance_date),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- ==========================
-- أنواع الإجازات - Leave Types
-- ==========================
CREATE TABLE IF NOT EXISTS leave_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    days_per_year INT DEFAULT 0,
    carry_over BOOLEAN DEFAULT FALSE,
    paid BOOLEAN DEFAULT TRUE,
    description TEXT
);

-- ============================
-- طلبات الإجازات - Leave Requests
-- ============================
CREATE TABLE IF NOT EXISTS leave_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count INT NOT NULL DEFAULT 1,
    reason TEXT,
    status ENUM('pending','approved','rejected','cancelled') DEFAULT 'pending',
    approved_by INT DEFAULT NULL,
    approved_at DATETIME,
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id),
    FOREIGN KEY (approved_by) REFERENCES employees(id) ON DELETE SET NULL
);

-- ============================================
-- رصيد الإجازات - Employee Leave Balance
-- ============================================
CREATE TABLE IF NOT EXISTS leave_balance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type_id INT NOT NULL,
    year YEAR NOT NULL,
    total_days INT DEFAULT 0,
    used_days INT DEFAULT 0,
    remaining_days INT GENERATED ALWAYS AS (total_days - used_days) STORED,
    UNIQUE KEY unique_balance (employee_id, leave_type_id, year),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
);

-- ========================
-- مسير الرواتب - Payroll
-- ========================
CREATE TABLE IF NOT EXISTS payroll (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT NOT NULL,
    payroll_month TINYINT NOT NULL,
    payroll_year YEAR NOT NULL,
    base_salary DECIMAL(12,2) NOT NULL,
    housing_allowance DECIMAL(12,2) DEFAULT 0,
    transportation_allowance DECIMAL(12,2) DEFAULT 0,
    meal_allowance DECIMAL(12,2) DEFAULT 0,
    other_allowances DECIMAL(12,2) DEFAULT 0,
    overtime_pay DECIMAL(12,2) DEFAULT 0,
    overtime_hours DECIMAL(6,2) DEFAULT 0,
    gross_salary DECIMAL(12,2) NOT NULL,
    -- خصومات
    absence_deduction DECIMAL(12,2) DEFAULT 0,
    late_deduction DECIMAL(12,2) DEFAULT 0,
    other_deductions DECIMAL(12,2) DEFAULT 0,
    -- التأمينات الاجتماعية (قانون 148/2019)
    social_insurance_employee DECIMAL(12,2) DEFAULT 0,   -- 11% على الموظف
    social_insurance_employer DECIMAL(12,2) DEFAULT 0,   -- 18.75% على صاحب العمل
    -- ضريبة الدخل المصرية
    taxable_income DECIMAL(12,2) DEFAULT 0,
    income_tax DECIMAL(12,2) DEFAULT 0,
    -- الصافي
    net_salary DECIMAL(12,2) NOT NULL,
    payment_date DATE,
    payment_method ENUM('cash','bank_transfer','check') DEFAULT 'bank_transfer',
    status ENUM('draft','approved','paid') DEFAULT 'draft',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_payroll (employee_id, payroll_month, payroll_year),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- ==========================
-- المستخدمين - Users (HR Staff)
-- ==========================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    role ENUM('admin','hr_manager','hr_officer','viewer') DEFAULT 'hr_officer',
    employee_id INT DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
);

-- ===================
-- بيانات أولية - Seed Data
-- ===================

-- أنواع الإجازات
INSERT INTO leave_types (name, days_per_year, carry_over, paid) VALUES
('إجازة سنوية', 21, TRUE, TRUE),
('إجازة مرضية', 90, FALSE, TRUE),
('إجازة عارضة', 6, FALSE, TRUE),
('إجازة الأمومة', 90, FALSE, TRUE),
('إجازة بدون راتب', 0, FALSE, FALSE),
('إجازة الحج', 30, FALSE, FALSE);

-- الأقسام
INSERT INTO departments (name, description) VALUES
('الإدارة العليا', 'مجلس الإدارة والمديرون التنفيذيون'),
('الموارد البشرية', 'إدارة شؤون الموظفين'),
('المالية والمحاسبة', 'الشؤون المالية والحسابات'),
('تقنية المعلومات', 'البنية التحتية والتطوير'),
('المبيعات والتسويق', 'فرق المبيعات والتسويق'),
('خدمة العملاء', 'دعم وخدمة العملاء'),
('العمليات', 'إدارة العمليات اليومية');

-- المسميات الوظيفية
INSERT INTO positions (title, department_id, min_salary, max_salary) VALUES
('مدير عام', 1, 30000, 80000),
('مدير موارد بشرية', 2, 15000, 35000),
('أخصائي موارد بشرية', 2, 7000, 15000),
('مدير مالي', 3, 15000, 40000),
('محاسب', 3, 5000, 12000),
('مدير تقنية المعلومات', 4, 18000, 45000),
('مطور برمجيات', 4, 8000, 25000),
('مدير مبيعات', 5, 12000, 30000),
('مندوب مبيعات', 5, 4000, 10000),
('مسؤول خدمة عملاء', 6, 3500, 7000),
('مدير عمليات', 7, 12000, 28000);

-- مستخدم Admin افتراضي (password: admin123)
INSERT INTO users (username, password, full_name, email, role) VALUES
('admin', '$2b$10$z7dPNcegHSMSGsGNgs37Re1VvGKsl2y7bAJ2TUZ0j.sqWIyRfvzay', 'مدير النظام', 'admin@company.com', 'admin');

-- ========================
-- Views للتقارير - Views
-- ========================
CREATE OR REPLACE VIEW v_employees_full AS
SELECT 
    e.id,
    e.employee_code,
    CONCAT(e.first_name, ' ', e.last_name) AS full_name,
    e.first_name,
    e.last_name,
    e.gender,
    e.birth_date,
    e.hire_date,
    TIMESTAMPDIFF(YEAR, e.hire_date, CURDATE()) AS years_of_service,
    e.employment_type,
    e.status,
    e.base_salary,
    e.email,
    e.phone,
    e.photo,
    d.name AS department_name,
    p.title AS position_title,
    CONCAT(m.first_name, ' ', m.last_name) AS manager_name
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id
LEFT JOIN positions p ON e.position_id = p.id
LEFT JOIN employees m ON e.manager_id = m.id;

CREATE OR REPLACE VIEW v_payroll_summary AS
SELECT 
    p.*,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    e.employee_code,
    d.name AS department_name,
    pos.title AS position_title
FROM payroll p
JOIN employees e ON p.employee_id = e.id
LEFT JOIN departments d ON e.department_id = d.id
LEFT JOIN positions pos ON e.position_id = pos.id;

CREATE OR REPLACE VIEW v_attendance_summary AS
SELECT 
    a.*,
    CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
    e.employee_code,
    d.name AS department_name
FROM attendance a
JOIN employees e ON a.employee_id = e.id
LEFT JOIN departments d ON e.department_id = d.id;
