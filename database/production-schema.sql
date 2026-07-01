-- =========================================================
-- SSMS production-quality normalized schema for MySQL 8.0
-- =========================================================

DROP DATABASE IF EXISTS ssms;
CREATE DATABASE ssms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ssms;

SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','teacher','student') NOT NULL,
  phone VARCHAR(15) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role_active (role, is_active)
) ENGINE=InnoDB;

CREATE TABLE departments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(10) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NOT NULL,
  head_teacher_id BIGINT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_departments_code (code),
  UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB;

CREATE TABLE teachers (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  employee_id VARCHAR(30) NOT NULL,
  department_id BIGINT NOT NULL,
  qualification VARCHAR(120) NOT NULL,
  specialization VARCHAR(120) NOT NULL,
  experience_years TINYINT UNSIGNED NOT NULL,
  office_room VARCHAR(20) NOT NULL,
  office_hours VARCHAR(80) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_teachers_user (user_id),
  UNIQUE KEY uq_teachers_employee (employee_id),
  KEY idx_teachers_department_active (department_id, is_active),
  CONSTRAINT fk_teachers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_teachers_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT chk_teachers_experience CHECK (experience_years BETWEEN 0 AND 45)
) ENGINE=InnoDB;

ALTER TABLE departments
  ADD CONSTRAINT fk_departments_head_teacher
  FOREIGN KEY (head_teacher_id) REFERENCES teachers(id) ON DELETE SET NULL;

CREATE TABLE students (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  enrollment_number VARCHAR(30) NOT NULL,
  department_id BIGINT NOT NULL,
  batch_year SMALLINT NOT NULL,
  current_semester TINYINT UNSIGNED NOT NULL,
  date_of_birth DATE NOT NULL,
  gender ENUM('Female','Male','Other') NOT NULL,
  address VARCHAR(300) NOT NULL,
  cgpa DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  status ENUM('active','graduated','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_students_user (user_id),
  UNIQUE KEY uq_students_enrollment (enrollment_number),
  KEY idx_students_department_semester (department_id, current_semester),
  KEY idx_students_batch_status (batch_year, status),
  KEY idx_students_cgpa (cgpa),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_students_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT chk_students_semester CHECK (current_semester BETWEEN 1 AND 8),
  CONSTRAINT chk_students_batch CHECK (batch_year BETWEEN 2020 AND 2026),
  CONSTRAINT chk_students_cgpa CHECK (cgpa BETWEEN 0 AND 10)
) ENGINE=InnoDB;

CREATE TABLE academic_years (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  year SMALLINT NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_academic_years_year (year),
  CONSTRAINT chk_academic_year_dates CHECK (starts_on < ends_on)
) ENGINE=InnoDB;

CREATE TABLE subjects (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  department_id BIGINT NOT NULL,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  semester TINYINT UNSIGNED NOT NULL,
  credits TINYINT UNSIGNED NOT NULL DEFAULT 3,
  max_internal_marks DECIMAL(5,2) NOT NULL DEFAULT 40.00,
  max_external_marks DECIMAL(5,2) NOT NULL DEFAULT 60.00,
  prerequisite_subject_id BIGINT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_subjects_code (code),
  UNIQUE KEY uq_subjects_dept_name_sem (department_id, name, semester),
  KEY idx_subjects_department_semester (department_id, semester),
  CONSTRAINT fk_subjects_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_subjects_prerequisite FOREIGN KEY (prerequisite_subject_id) REFERENCES subjects(id) ON DELETE SET NULL,
  CONSTRAINT chk_subjects_semester CHECK (semester BETWEEN 1 AND 8),
  CONSTRAINT chk_subjects_credits CHECK (credits BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE classes (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  subject_id BIGINT NOT NULL,
  teacher_id BIGINT NOT NULL,
  academic_year_id BIGINT NOT NULL,
  semester TINYINT UNSIGNED NOT NULL,
  section CHAR(1) NOT NULL,
  room_number VARCHAR(20) NOT NULL,
  schedule_days VARCHAR(20) NOT NULL,
  schedule_time VARCHAR(20) NOT NULL,
  capacity SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_classes_section (subject_id, academic_year_id, semester, section),
  KEY idx_classes_teacher_year (teacher_id, academic_year_id),
  KEY idx_classes_subject_year (subject_id, academic_year_id),
  KEY idx_classes_year_semester (academic_year_id, semester),
  CONSTRAINT fk_classes_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
  CONSTRAINT fk_classes_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_classes_academic_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT,
  CONSTRAINT chk_classes_semester CHECK (semester BETWEEN 1 AND 8),
  CONSTRAINT chk_classes_capacity CHECK (capacity BETWEEN 20 AND 90)
) ENGINE=InnoDB;

CREATE TABLE class_enrollment (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  student_id BIGINT NOT NULL,
  class_id BIGINT NOT NULL,
  enrolled_on DATE NOT NULL,
  status ENUM('enrolled','dropped','completed') NOT NULL DEFAULT 'enrolled',
  UNIQUE KEY uq_class_enrollment_student_class (student_id, class_id),
  KEY idx_class_enrollment_class_status (class_id, status),
  KEY idx_class_enrollment_student_status (student_id, status),
  CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollment_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE attendance (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  enrollment_id BIGINT NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present','Absent','Late','Excused') NOT NULL,
  marked_by_teacher_id BIGINT NOT NULL,
  remarks VARCHAR(250) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance_enrollment_date (enrollment_id, attendance_date),
  KEY idx_attendance_date_status (attendance_date, status),
  KEY idx_attendance_teacher_date (marked_by_teacher_id, attendance_date),
  CONSTRAINT fk_attendance_enrollment FOREIGN KEY (enrollment_id) REFERENCES class_enrollment(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_teacher FOREIGN KEY (marked_by_teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE grading_scales (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  grade VARCHAR(3) NOT NULL,
  min_marks DECIMAL(5,2) NOT NULL,
  max_marks DECIMAL(5,2) NOT NULL,
  grade_point DECIMAL(3,2) NOT NULL,
  description VARCHAR(80) NOT NULL,
  UNIQUE KEY uq_grading_grade (grade),
  UNIQUE KEY uq_grading_range (min_marks, max_marks),
  CONSTRAINT chk_grading_range CHECK (min_marks >= 0 AND max_marks <= 100 AND min_marks <= max_marks),
  CONSTRAINT chk_grading_points CHECK (grade_point BETWEEN 0 AND 10)
) ENGINE=InnoDB;

CREATE TABLE marks (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  enrollment_id BIGINT NOT NULL,
  internal_marks DECIMAL(5,2) NOT NULL,
  external_marks DECIMAL(5,2) NOT NULL,
  total_marks DECIMAL(5,2) GENERATED ALWAYS AS (internal_marks + external_marks) STORED,
  grade_id BIGINT NULL,
  exam_date DATE NOT NULL,
  evaluated_by_teacher_id BIGINT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_marks_enrollment (enrollment_id),
  KEY idx_marks_grade_total (grade_id, total_marks),
  KEY idx_marks_teacher_date (evaluated_by_teacher_id, exam_date),
  CONSTRAINT fk_marks_enrollment FOREIGN KEY (enrollment_id) REFERENCES class_enrollment(id) ON DELETE CASCADE,
  CONSTRAINT fk_marks_grade FOREIGN KEY (grade_id) REFERENCES grading_scales(id) ON DELETE SET NULL,
  CONSTRAINT fk_marks_teacher FOREIGN KEY (evaluated_by_teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT,
  CONSTRAINT chk_marks_internal CHECK (internal_marks BETWEEN 0 AND 40),
  CONSTRAINT chk_marks_external CHECK (external_marks BETWEEN 0 AND 60)
) ENGINE=InnoDB;

CREATE TABLE assignments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  class_id BIGINT NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  max_marks DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  assigned_on DATE NOT NULL,
  due_on DATE NOT NULL,
  created_by_teacher_id BIGINT NOT NULL,
  status ENUM('draft','published','closed') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_assignments_class_title (class_id, title),
  KEY idx_assignments_class_due (class_id, due_on),
  CONSTRAINT fk_assignments_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_teacher FOREIGN KEY (created_by_teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT,
  CONSTRAINT chk_assignments_dates CHECK (assigned_on <= due_on),
  CONSTRAINT chk_assignments_max_marks CHECK (max_marks > 0 AND max_marks <= 100)
) ENGINE=InnoDB;

CREATE TABLE assignment_submissions (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  assignment_id BIGINT NOT NULL,
  enrollment_id BIGINT NOT NULL,
  submitted_at DATETIME NULL,
  marks_obtained DECIMAL(5,2) NULL,
  status ENUM('submitted','late','missing','graded') NOT NULL,
  feedback VARCHAR(500) NULL,
  UNIQUE KEY uq_submission_assignment_enrollment (assignment_id, enrollment_id),
  KEY idx_submission_status (status),
  KEY idx_submission_enrollment (enrollment_id),
  CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  CONSTRAINT fk_submission_enrollment FOREIGN KEY (enrollment_id) REFERENCES class_enrollment(id) ON DELETE CASCADE,
  CONSTRAINT chk_submission_marks CHECK (marks_obtained IS NULL OR marks_obtained BETWEEN 0 AND 100)
) ENGINE=InnoDB;

CREATE TABLE announcements (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  created_by_user_id BIGINT NOT NULL,
  target_department_id BIGINT NULL,
  target_class_id BIGINT NULL,
  target_role ENUM('admin','teacher','student','all') NOT NULL DEFAULT 'all',
  priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  published_at DATETIME NOT NULL,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_announcements_target (target_role, target_department_id, target_class_id),
  KEY idx_announcements_priority_published (priority, published_at),
  FULLTEXT KEY ft_announcements_title_message (title, message),
  CONSTRAINT fk_announcements_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_announcements_department FOREIGN KEY (target_department_id) REFERENCES departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_announcements_class FOREIGN KEY (target_class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  title VARCHAR(160) NOT NULL,
  message VARCHAR(500) NOT NULL,
  category ENUM('attendance','marks','assignment','announcement','system') NOT NULL,
  related_table VARCHAR(64) NULL,
  related_id BIGINT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at DATETIME NULL,
  KEY idx_notifications_user_read_created (user_id, is_read, created_at),
  KEY idx_notifications_category (category),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NULL,
  action VARCHAR(80) NOT NULL,
  table_name VARCHAR(64) NOT NULL,
  record_id BIGINT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NOT NULL,
  user_agent VARCHAR(300) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_user_created (user_id, created_at),
  KEY idx_audit_table_record (table_name, record_id),
  KEY idx_audit_action_created (action, created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO grading_scales (grade, min_marks, max_marks, grade_point, description) VALUES
('O', 90, 100, 10.00, 'Outstanding'),
('A+', 80, 89.99, 9.00, 'Excellent'),
('A', 70, 79.99, 8.00, 'Very Good'),
('B+', 60, 69.99, 7.00, 'Good'),
('B', 50, 59.99, 6.00, 'Average'),
('C', 40, 49.99, 5.00, 'Pass'),
('F', 0, 39.99, 0.00, 'Fail');
