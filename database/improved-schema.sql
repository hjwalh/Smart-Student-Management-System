-- =========================================
-- SMART STUDENT MANAGEMENT SYSTEM (SSMS)
-- IMPROVED PRODUCTION-READY DATABASE SCHEMA
-- =========================================

DROP DATABASE IF EXISTS ssms;
CREATE DATABASE IF NOT EXISTS ssms;
USE ssms;

-- =========================================
-- USERS TABLE (WITH SECURITY & TIMESTAMPS)
-- =========================================

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin','teacher','student') NOT NULL DEFAULT 'student',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    failed_login_attempts INT DEFAULT 0,
    locked_until TIMESTAMP NULL,
    profile_image VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_is_active (is_active),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- DEPARTMENTS TABLE
-- =========================================

CREATE TABLE departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    head_id INT,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_code (code),
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- STUDENTS TABLE
-- =========================================

CREATE TABLE students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    enrollment_number VARCHAR(50) UNIQUE NOT NULL,
    course VARCHAR(100) NOT NULL,
    semester INT NOT NULL DEFAULT 1,
    phone VARCHAR(15),
    address TEXT,
    date_of_birth DATE,
    batch_year INT,
    department_id INT,
    cgpa DECIMAL(3,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    INDEX idx_enrollment_number (enrollment_number),
    INDEX idx_semester (semester),
    INDEX idx_department_id (department_id),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- TEACHERS TABLE
-- =========================================

CREATE TABLE teachers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    department_id INT,
    qualification VARCHAR(100),
    specialization VARCHAR(100),
    experience_years INT DEFAULT 0,
    office_hours VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    INDEX idx_employee_id (employee_id),
    INDEX idx_department_id (department_id),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- SUBJECTS TABLE
-- =========================================

CREATE TABLE subjects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    subject_code VARCHAR(20) UNIQUE NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    credits INT NOT NULL DEFAULT 3,
    max_marks DECIMAL(5,2) DEFAULT 100.00,
    department_id INT,
    prerequisite_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (prerequisite_id) REFERENCES subjects(id) ON DELETE SET NULL,
    INDEX idx_subject_code (subject_code),
    INDEX idx_semester (semester),
    INDEX idx_department_id (department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- CLASSES/SECTIONS TABLE
-- =========================================

CREATE TABLE classes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    teacher_id INT,
    subject_id INT NOT NULL,
    semester INT NOT NULL,
    academic_year INT NOT NULL,
    room_number VARCHAR(50),
    schedule_days VARCHAR(100),
    schedule_time VARCHAR(50),
    max_students INT DEFAULT 50,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    INDEX idx_code (code),
    INDEX idx_teacher_id (teacher_id),
    INDEX idx_subject_id (subject_id),
    INDEX idx_academic_year (academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- CLASS ENROLLMENT TABLE
-- =========================================

CREATE TABLE class_enrollment (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    class_id INT NOT NULL,
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    grade VARCHAR(5),
    UNIQUE KEY unique_enrollment (student_id, class_id),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    INDEX idx_student_id (student_id),
    INDEX idx_class_id (class_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- ATTENDANCE TABLE (IMPROVED)
-- =========================================

CREATE TABLE attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    class_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('Present','Absent','Late','Excused') NOT NULL,
    remarks TEXT,
    marked_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_attendance (student_id, class_id, attendance_date),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_attendance_date (attendance_date),
    INDEX idx_student_id (student_id),
    INDEX idx_class_id (class_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- MARKS TABLE (IMPROVED)
-- =========================================

CREATE TABLE marks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    subject_id INT NOT NULL,
    class_id INT NOT NULL,
    semester INT NOT NULL,
    internal_marks DECIMAL(5,2) DEFAULT 0.00,
    external_marks DECIMAL(5,2) DEFAULT 0.00,
    total_marks DECIMAL(5,2) GENERATED ALWAYS AS ((internal_marks * 0.4) + (external_marks * 0.6)) STORED,
    grade VARCHAR(5),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_marks (student_id, subject_id, class_id, semester),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    INDEX idx_student_id (student_id),
    INDEX idx_subject_id (subject_id),
    INDEX idx_semester (semester)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- GRADING SCALES TABLE
-- =========================================

CREATE TABLE grading_scales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    min_marks DECIMAL(5,2) NOT NULL,
    max_marks DECIMAL(5,2) NOT NULL,
    grade VARCHAR(5) NOT NULL,
    grade_point DECIMAL(3,2),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_scale (name, min_marks, max_marks),
    INDEX idx_grade (grade)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- ANNOUNCEMENTS TABLE (IMPROVED)
-- =========================================

CREATE TABLE announcements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_by INT NOT NULL,
    target_class_id INT,
    target_role ENUM('admin','teacher','student','all') DEFAULT 'all',
    priority ENUM('low','medium','high') DEFAULT 'medium',
    is_pinned BOOLEAN DEFAULT FALSE,
    view_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (target_class_id) REFERENCES classes(id) ON DELETE SET NULL,
    INDEX idx_created_at (created_at),
    INDEX idx_priority (priority),
    INDEX idx_is_pinned (is_pinned),
    INDEX idx_target_role (target_role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- ANALYTICS TABLE
-- =========================================

CREATE TABLE analytics (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================
-- SEEDED DATA
-- =========================================

-- INSERT ADMIN USER
INSERT INTO users (name, email, password, role, is_active)
VALUES ('Admin User', 'admin@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'admin', TRUE);

-- INSERT DEPARTMENTS
INSERT INTO departments (code, name, description, is_active)
VALUES
('CS', 'Computer Science', 'Department of Computer Science and Engineering', TRUE),
('IT', 'Information Technology', 'Department of Information Technology', TRUE),
('AI', 'Artificial Intelligence', 'Department of Artificial Intelligence', TRUE),
('DS', 'Data Science', 'Department of Data Science', TRUE),
('CY', 'Cyber Security', 'Department of Cyber Security', TRUE);

-- INSERT TEACHER USERS
INSERT INTO users (name, email, password, role, is_active)
VALUES
('Dr. Rajesh Sharma', 'rajesh@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'teacher', TRUE),
('Prof. Anita Patel', 'anita@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'teacher', TRUE),
('Dr. Kunal Mehta', 'kunal@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'teacher', TRUE),
('Prof. Sneha Joshi', 'sneha@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'teacher', TRUE),
('Dr. Vivek Shah', 'vivek@ssms.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'teacher', TRUE);

-- INSERT TEACHERS DATA
INSERT INTO teachers (user_id, employee_id, department_id, qualification, specialization, experience_years, is_active)
VALUES
(2, 'EMP101', 1, 'PhD Computer Science', 'Databases', 8, TRUE),
(3, 'EMP102', 2, 'M.Tech IT', 'Cloud Computing', 6, TRUE),
(4, 'EMP103', 3, 'PhD AI', 'Machine Learning', 10, TRUE),
(5, 'EMP104', 5, 'M.Tech Cyber Security', 'Network Security', 5, TRUE),
(6, 'EMP105', 4, 'PhD Data Science', 'Big Data Analytics', 7, TRUE);

-- INSERT STUDENT USERS
INSERT INTO users (name, email, password, role, is_active)
VALUES
('Aarav Patel', 'aarav@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Riya Shah', 'riya@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Vivaan Mehta', 'vivaan@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Diya Joshi', 'diya@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Krish Desai', 'krish@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Anaya Trivedi', 'anaya@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Yash Modi', 'yash@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Kavya Shah', 'kavya@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Aryan Patel', 'aryan@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE),
('Mihika Jain', 'mihika@student.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFm', 'student', TRUE);

-- INSERT STUDENTS DATA
INSERT INTO students (user_id, enrollment_number, course, semester, phone, address, date_of_birth, batch_year, department_id, cgpa, is_active)
VALUES
(7, 'SSMS2026001', 'B.Tech CSE', 4, '9876543210', 'Ahmedabad', '2004-03-15', 2022, 1, 3.8, TRUE),
(8, 'SSMS2026002', 'B.Tech CSE', 4, '9876543211', 'Surat', '2004-05-22', 2022, 1, 3.6, TRUE),
(9, 'SSMS2026003', 'B.Tech IT', 6, '9876543212', 'Vadodara', '2003-07-10', 2021, 2, 3.9, TRUE),
(10, 'SSMS2026004', 'B.Tech AI', 2, '9876543213', 'Rajkot', '2005-01-08', 2023, 3, 3.7, TRUE),
(11, 'SSMS2026005', 'B.Tech CSE', 8, '9876543214', 'Ahmedabad', '2002-11-25', 2020, 1, 3.5, TRUE),
(12, 'SSMS2026006', 'B.Tech DS', 4, '9876543215', 'Gandhinagar', '2004-09-12', 2022, 4, 3.85, TRUE),
(13, 'SSMS2026007', 'B.Tech Cyber Security', 6, '9876543216', 'Bhavnagar', '2003-04-30', 2021, 5, 3.75, TRUE),
(14, 'SSMS2026008', 'B.Tech AI', 2, '9876543217', 'Surat', '2005-02-18', 2023, 3, 3.9, TRUE),
(15, 'SSMS2026009', 'B.Tech IT', 8, '9876543218', 'Ahmedabad', '2002-06-05', 2020, 2, 3.65, TRUE),
(16, 'SSMS2026010', 'B.Tech DS', 4, '9876543219', 'Anand', '2004-08-14', 2022, 4, 3.8, TRUE);

-- INSERT SUBJECTS
INSERT INTO subjects (subject_code, subject_name, semester, credits, max_marks, department_id, is_active)
VALUES
('CS401', 'Database Management Systems', 4, 4, 100, 1, TRUE),
('CS402', 'Operating Systems', 4, 4, 100, 1, TRUE),
('IT601', 'Cloud Computing', 6, 4, 100, 2, TRUE),
('AI201', 'Introduction to AI', 2, 3, 100, 3, TRUE),
('CS801', 'Machine Learning', 8, 5, 100, 1, TRUE),
('DS401', 'Data Analytics', 4, 4, 100, 4, TRUE),
('CY601', 'Network Security', 6, 4, 100, 5, TRUE),
('AI202', 'Python for AI', 2, 3, 100, 3, TRUE),
('IT801', 'Big Data', 8, 5, 100, 2, TRUE),
('DS402', 'Data Visualization', 4, 4, 100, 4, TRUE);

-- INSERT GRADING SCALES
INSERT INTO grading_scales (name, min_marks, max_marks, grade, grade_point, description)
VALUES
('Standard Grading', 90, 100, 'A+', 4.0, 'Excellent'),
('Standard Grading', 80, 89, 'A', 3.8, 'Very Good'),
('Standard Grading', 70, 79, 'B', 3.5, 'Good'),
('Standard Grading', 60, 69, 'C', 3.0, 'Average'),
('Standard Grading', 50, 59, 'D', 2.0, 'Below Average'),
('Standard Grading', 0, 49, 'F', 0.0, 'Fail');

-- INSERT CLASSES
INSERT INTO classes (name, code, teacher_id, subject_id, semester, academic_year, room_number, schedule_days, schedule_time, max_students, is_active)
VALUES
('CSE-4A', 'CSE-4A-DBMS', 2, 1, 4, 2026, '101', 'MWF', '09:00-10:30', 40, TRUE),
('CSE-4B', 'CSE-4B-OS', 2, 2, 4, 2026, '102', 'TTh', '11:00-12:30', 40, TRUE),
('IT-6A', 'IT-6A-CLOUD', 3, 3, 6, 2026, '201', 'MWF', '14:00-15:30', 35, TRUE),
('AI-2A', 'AI-2A-INTRO', 4, 4, 2, 2026, '301', 'TTh', '10:00-11:30', 30, TRUE),
('CSE-8A', 'CSE-8A-ML', 4, 5, 8, 2026, '302', 'MWF', '15:00-16:30', 25, TRUE);

-- INSERT CLASS ENROLLMENTS
INSERT INTO class_enrollment (student_id, class_id)
VALUES
(7, 1), (8, 1),
(7, 2), (8, 2),
(9, 3),
(10, 4), (14, 4),
(11, 5);

-- INSERT ATTENDANCE RECORDS
INSERT INTO attendance (student_id, class_id, attendance_date, status, marked_by)
VALUES
(7, 1, '2026-05-01', 'Present', 2),
(7, 1, '2026-05-02', 'Present', 2),
(8, 1, '2026-05-01', 'Absent', 2),
(8, 1, '2026-05-02', 'Present', 2),
(9, 3, '2026-05-01', 'Late', 3),
(10, 4, '2026-05-03', 'Present', 4),
(11, 5, '2026-05-03', 'Present', 4),
(12, 1, '2026-05-04', 'Excused', 2),
(13, 3, '2026-05-04', 'Present', 3),
(14, 4, '2026-05-05', 'Absent', 4);

-- INSERT MARKS RECORDS
INSERT INTO marks (student_id, subject_id, class_id, semester, internal_marks, external_marks, grade)
VALUES
(7, 1, 1, 4, 28, 60, 'A'),
(8, 1, 1, 4, 22, 50, 'B'),
(9, 3, 3, 6, 26, 58, 'A'),
(10, 4, 4, 2, 24, 61, 'A'),
(11, 5, 5, 8, 29, 65, 'A+'),
(12, 1, 1, 4, 20, 49, 'C'),
(13, 3, 3, 6, 27, 55, 'A'),
(14, 4, 4, 2, 18, 45, 'C'),
(15, 2, 2, 4, 30, 67, 'A+'),
(16, 10, 1, 4, 25, 59, 'A');

-- INSERT ANNOUNCEMENTS
INSERT INTO announcements (title, message, created_by, target_role, priority, is_pinned)
VALUES
('Semester Examination Schedule', 'Semester exams will begin from June 10, 2026. Please check notice board for details.', 1, 'all', 'high', TRUE),
('Holiday Notice', 'College will remain closed on May 30 due to maintenance and sanitization.', 1, 'all', 'medium', FALSE),
('Attendance Alert', 'Students below 75% attendance must contact administration immediately.', 1, 'student', 'high', TRUE),
('Workshop - AI & Data Science', 'AI and Data Science workshop scheduled next week. Registration link sent to emails.', 1, 'student', 'medium', FALSE),
('Grade Submission Deadline', 'Teachers must submit final grades by June 8, 2026.', 1, 'teacher', 'high', TRUE);

-- =========================================
-- SAMPLE QUERIES
-- =========================================

-- Attendance Report by Student
SELECT 
    s.enrollment_number,
    u.name,
    COUNT(a.id) as total_records,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present,
    SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as absent,
    SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) as late,
    ROUND(
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END)
        * 100.0 / COUNT(a.id),
        2
    ) AS attendance_percentage
FROM attendance a
JOIN class_enrollment ce ON a.student_id = ce.student_id
JOIN students s ON a.student_id = s.user_id
JOIN users u ON s.user_id = u.id
GROUP BY s.id
ORDER BY attendance_percentage DESC;

-- Student Marks Report
SELECT 
    u.name,
    s.enrollment_number,
    s.course,
    sub.subject_name,
    m.internal_marks,
    m.external_marks,
    m.total_marks,
    m.grade,
    gs.grade_point
FROM marks m
JOIN class_enrollment ce ON m.student_id = ce.student_id
JOIN students s ON m.student_id = s.user_id
JOIN users u ON s.user_id = u.id
JOIN subjects sub ON m.subject_id = sub.id
LEFT JOIN grading_scales gs ON m.grade = gs.grade
ORDER BY u.name, sub.subject_name;

-- Class Performance Analysis
SELECT 
    c.name,
    c.code,
    sub.subject_name,
    COUNT(ce.student_id) as enrolled_students,
    ROUND(AVG(m.total_marks), 2) as avg_marks,
    MAX(m.total_marks) as highest_marks,
    MIN(m.total_marks) as lowest_marks
FROM classes c
JOIN class_enrollment ce ON c.id = ce.class_id
JOIN subjects sub ON c.subject_id = sub.id
LEFT JOIN marks m ON ce.student_id = m.student_id AND c.subject_id = m.subject_id
GROUP BY c.id
ORDER BY c.name;

-- Teacher Performance Report
SELECT 
    u.name,
    t.employee_id,
    d.name as department,
    COUNT(DISTINCT c.id) as classes_assigned,
    COUNT(DISTINCT ce.student_id) as total_students
FROM teachers t
JOIN users u ON t.user_id = u.id
LEFT JOIN departments d ON t.department_id = d.id
LEFT JOIN classes c ON t.user_id = c.teacher_id
LEFT JOIN class_enrollment ce ON c.id = ce.class_id
GROUP BY t.id
ORDER BY u.name;

-- =========================================
-- ADDITIONAL INDEXES, FULLTEXT, AND VIEWS
-- These help analytics/report queries and search performance
-- =========================================

-- Additional indexes for analytics
ALTER TABLE marks ADD INDEX idx_marks_class_total (class_id, total_marks);
ALTER TABLE marks ADD INDEX idx_marks_student_semester (student_id, semester);
ALTER TABLE attendance ADD INDEX idx_attendance_student_date (student_id, attendance_date);
ALTER TABLE classes ADD INDEX idx_classes_teacher_subject (teacher_id, subject_id);

-- Fulltext search for announcements (title + message)
ALTER TABLE announcements ADD FULLTEXT INDEX ft_announcements_title_msg (title, message);

-- View: Student summary (credits, avg marks, weighted avg)
CREATE OR REPLACE VIEW vw_student_summary AS
SELECT
    u.id AS user_id,
    u.name,
    s.enrollment_number,
    COALESCE(SUM(sub.credits), 0) AS total_credits,
    ROUND(COALESCE(AVG(m.total_marks), 0), 2) AS average_marks,
    ROUND(
        COALESCE(
            (SUM((m.total_marks) * COALESCE(sub.credits, 0)) / NULLIF(SUM(COALESCE(sub.credits,0)),0)),
            0
        ),
        2
    ) AS weighted_score_sum
FROM users u
JOIN students s ON u.id = s.user_id
LEFT JOIN marks m ON u.id = m.student_id
LEFT JOIN subjects sub ON m.subject_id = sub.id
GROUP BY u.id;

-- View: Class performance summary
CREATE OR REPLACE VIEW vw_class_performance AS
SELECT
    c.id AS class_id,
    c.name AS class_name,
    c.code AS class_code,
    COUNT(DISTINCT ce.student_id) AS enrolled_students,
    ROUND(AVG(m.total_marks), 2) AS avg_marks,
    MAX(m.total_marks) AS highest_marks,
    MIN(m.total_marks) AS lowest_marks
FROM classes c
LEFT JOIN class_enrollment ce ON c.id = ce.class_id
LEFT JOIN marks m ON ce.student_id = m.student_id AND m.class_id = c.id
GROUP BY c.id;

-- View: Marks analytics per subject (global)
CREATE OR REPLACE VIEW vw_subject_marks_analytics AS
SELECT
    s.id AS subject_id,
    s.subject_name,
    s.subject_code,
    COUNT(m.id) AS total_records,
    ROUND(AVG(m.total_marks), 2) AS average_marks,
    MAX(m.total_marks) AS highest_marks,
    MIN(m.total_marks) AS lowest_marks,
    COUNT(DISTINCT m.student_id) AS student_count
FROM subjects s
LEFT JOIN marks m ON s.id = m.subject_id
GROUP BY s.id;

-- Notes:
-- 1) Views provide quick read-only aggregations for reports and analytics endpoints.
-- 2) If you plan to run these on a large production dataset, consider materialized views
--    (via scheduled refresh tables) and additional composite indexes to match query patterns.
