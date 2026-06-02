-- Smart Student Management System (SSMS) Database Schema
-- Enhanced with better normalization, grading system, and analytics support

CREATE DATABASE IF NOT EXISTS ssms;
USE ssms;

-- Grading Scales Table (Grade system)
CREATE TABLE IF NOT EXISTS grading_scales (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  min_marks DECIMAL(5,2) NOT NULL,
  max_marks DECIMAL(5,2) NOT NULL,
  grade VARCHAR(5) NOT NULL,
  grade_point DECIMAL(3,2),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_scale (name, min_marks, max_marks)
);

-- Users Table (Core authentication - Enhanced with security)
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role ENUM('admin', 'teacher', 'student') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP NULL,
  failed_login_attempts INT DEFAULT 0,
  locked_until TIMESTAMP NULL,
  profile_image VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_is_active (is_active)
);

-- Departments Table (Better normalization)
CREATE TABLE IF NOT EXISTS departments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  head_id INT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Students Table (Enhanced with better normalization)
CREATE TABLE IF NOT EXISTS students (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  enrollment_number VARCHAR(50) UNIQUE NOT NULL,
  date_of_birth DATE,
  phone VARCHAR(15),
  address TEXT,
  semester INT DEFAULT 1,
  batch_year INT,
  department_id INT,
  cgpa DECIMAL(3,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_semester (semester),
  INDEX idx_cgpa (cgpa)
);

-- Teachers Table (Enhanced with better normalization)
CREATE TABLE IF NOT EXISTS teachers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  employee_id VARCHAR(50) UNIQUE NOT NULL,
  department_id INT,
  qualification VARCHAR(255),
  specialization VARCHAR(255),
  experience_years INT DEFAULT 0,
  office_hours VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_department (department_id)
);

-- Subjects Table (Enhanced with department reference)
CREATE TABLE IF NOT EXISTS subjects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  credits INT DEFAULT 3,
  prerequisite_id INT,
  semester INT,
  department_id INT,
  max_marks DECIMAL(5,2) DEFAULT 100,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (prerequisite_id) REFERENCES subjects(id) ON DELETE SET NULL,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_semester (semester),
  INDEX idx_department (department_id)
);

-- Classes/Sections Table (Enhanced)
CREATE TABLE IF NOT EXISTS classes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  teacher_id INT,
  subject_id INT,
  semester INT,
  academic_year INT,
  room_number VARCHAR(50),
  schedule_days VARCHAR(100),
  schedule_time VARCHAR(50),
  max_students INT DEFAULT 50,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  INDEX idx_academic_year (academic_year),
  INDEX idx_semester (semester)
);

-- Class Enrollment (Student-Class mapping - Enhanced)
CREATE TABLE IF NOT EXISTS class_enrollment (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  class_id INT NOT NULL,
  enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  grade_id INT,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (grade_id) REFERENCES grading_scales(id) ON DELETE SET NULL,
  UNIQUE KEY unique_enrollment (student_id, class_id),
  INDEX idx_student (student_id),
  INDEX idx_class (class_id)
);

-- Attendance Table (Enhanced with better indexing)
CREATE TABLE IF NOT EXISTS attendance (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  class_id INT NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present', 'Absent', 'Late', 'Excused') NOT NULL,
  remarks TEXT,
  marked_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_attendance (student_id, class_id, attendance_date),
  INDEX idx_attendance_date (attendance_date),
  INDEX idx_attendance_student (student_id)
);

-- Marks Table (Enhanced with grading reference)
CREATE TABLE IF NOT EXISTS marks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  class_id INT NOT NULL,
  semester INT NOT NULL,
  internal_marks DECIMAL(5,2) DEFAULT 0,
  external_marks DECIMAL(5,2) DEFAULT 0,
  total_marks DECIMAL(5,2) GENERATED ALWAYS AS ((internal_marks * 0.4) + (external_marks * 0.6)) STORED,
  grade_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (grade_id) REFERENCES grading_scales(id) ON DELETE SET NULL,
  UNIQUE KEY unique_marks (student_id, subject_id, class_id, semester),
  INDEX idx_marks_student (student_id),
  INDEX idx_marks_subject (subject_id),
  INDEX idx_marks_semester (semester)
);

-- Announcements Table (Enhanced with better visibility control)
CREATE TABLE IF NOT EXISTS announcements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  created_by INT NOT NULL,
  target_class_id INT,
  target_role ENUM('admin', 'teacher', 'student', 'all') DEFAULT 'all',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  is_pinned BOOLEAN DEFAULT FALSE,
  view_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (target_class_id) REFERENCES classes(id) ON DELETE SET NULL,
  INDEX idx_created_at (created_at),
  INDEX idx_priority (priority),
  INDEX idx_is_pinned (is_pinned)
);

-- Analytics/Dashboard Data Table (For performance tracking)
CREATE TABLE IF NOT EXISTS analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  metric_type VARCHAR(100) NOT NULL,
  metric_value DECIMAL(10,2),
  student_id INT,
  class_id INT,
  subject_id INT,
  recorded_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  INDEX idx_metric_type (metric_type),
  INDEX idx_recorded_date (recorded_date),
  INDEX idx_student_id (student_id)
);

-- Audit Log Table (For security and compliance)
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  action VARCHAR(255) NOT NULL,
  table_name VARCHAR(100),
  record_id INT,
  old_values JSON,
  new_values JSON,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at),
  INDEX idx_action (action)
);

-- Comprehensive Indexes for better query performance
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_user_is_active ON users(is_active);
CREATE INDEX idx_user_role ON users(role);

CREATE INDEX idx_student_user ON students(user_id);
CREATE INDEX idx_student_department ON students(department_id);
CREATE INDEX idx_student_active ON students(is_active);

CREATE INDEX idx_teacher_user ON teachers(user_id);
CREATE INDEX idx_teacher_department ON teachers(department_id);

CREATE INDEX idx_subject_code ON subjects(code);
CREATE INDEX idx_subject_department ON subjects(department_id);

CREATE INDEX idx_class_teacher ON classes(teacher_id);
CREATE INDEX idx_class_subject ON classes(subject_id);
CREATE INDEX idx_class_active ON classes(is_active);

CREATE INDEX idx_enrollment_student ON class_enrollment(student_id);
CREATE INDEX idx_enrollment_class ON class_enrollment(class_id);

CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_date ON attendance(attendance_date);
CREATE INDEX idx_attendance_status ON attendance(status);
CREATE INDEX idx_attendance_class ON attendance(class_id);

CREATE INDEX idx_marks_student ON marks(student_id);
CREATE INDEX idx_marks_subject ON marks(subject_id);
CREATE INDEX idx_marks_class ON marks(class_id);
CREATE INDEX idx_marks_semester ON marks(semester);

CREATE INDEX idx_announcement_created_by ON announcements(created_by);
CREATE INDEX idx_announcement_class ON announcements(target_class_id);

CREATE INDEX idx_analytics_metric ON analytics(metric_type);
CREATE INDEX idx_analytics_student ON analytics(student_id);
CREATE INDEX idx_analytics_date ON analytics(recorded_date);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_date ON audit_logs(created_at);

CREATE INDEX idx_department_name ON departments(name);
