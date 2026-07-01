-- =========================================================
-- SSMS reporting and analytics views for MySQL 8.0
-- =========================================================

USE ssms;

CREATE OR REPLACE VIEW vw_student_profile AS
SELECT
  st.id AS student_id,
  u.id AS user_id,
  u.name,
  u.email,
  u.phone,
  st.enrollment_number,
  d.code AS department_code,
  d.name AS department_name,
  st.batch_year,
  st.current_semester,
  st.cgpa,
  st.status
FROM students st
JOIN users u ON u.id = st.user_id
JOIN departments d ON d.id = st.department_id;

CREATE OR REPLACE VIEW vw_class_roster AS
SELECT
  c.id AS class_id,
  ay.year AS academic_year,
  d.code AS department_code,
  s.code AS subject_code,
  s.name AS subject_name,
  c.semester,
  c.section,
  CONCAT(s.code, '-', ay.year, '-', c.section) AS class_code,
  tu.name AS teacher_name,
  st.id AS student_id,
  su.name AS student_name,
  st.enrollment_number,
  ce.status AS enrollment_status
FROM class_enrollment ce
JOIN classes c ON c.id = ce.class_id
JOIN academic_years ay ON ay.id = c.academic_year_id
JOIN subjects s ON s.id = c.subject_id
JOIN departments d ON d.id = s.department_id
JOIN teachers t ON t.id = c.teacher_id
JOIN users tu ON tu.id = t.user_id
JOIN students st ON st.id = ce.student_id
JOIN users su ON su.id = st.user_id;

CREATE OR REPLACE VIEW vw_student_attendance_summary AS
SELECT
  st.id AS student_id,
  st.enrollment_number,
  u.name AS student_name,
  d.code AS department_code,
  ay.year AS academic_year,
  c.semester,
  COUNT(a.id) AS total_sessions,
  SUM(a.status = 'Present') AS present_count,
  SUM(a.status = 'Late') AS late_count,
  SUM(a.status = 'Excused') AS excused_count,
  SUM(a.status = 'Absent') AS absent_count,
  ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) AS attendance_percentage,
  CASE
    WHEN ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) >= 90 THEN 'Excellent'
    WHEN ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) >= 80 THEN 'Good'
    WHEN ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) >= 65 THEN 'Average'
    WHEN ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) >= 50 THEN 'Weak'
    ELSE 'Critical'
  END AS attendance_band
FROM attendance a
JOIN class_enrollment ce ON ce.id = a.enrollment_id
JOIN students st ON st.id = ce.student_id
JOIN users u ON u.id = st.user_id
JOIN departments d ON d.id = st.department_id
JOIN classes c ON c.id = ce.class_id
JOIN academic_years ay ON ay.id = c.academic_year_id
GROUP BY st.id, ay.year, c.semester;

CREATE OR REPLACE VIEW vw_class_attendance_summary AS
SELECT
  c.id AS class_id,
  ay.year AS academic_year,
  d.code AS department_code,
  s.code AS subject_code,
  s.name AS subject_name,
  c.semester,
  c.section,
  COUNT(DISTINCT ce.student_id) AS enrolled_students,
  COUNT(a.id) AS total_attendance_records,
  ROUND(SUM(a.status IN ('Present','Late','Excused')) * 100.0 / NULLIF(COUNT(a.id), 0), 2) AS class_attendance_percentage
FROM classes c
JOIN academic_years ay ON ay.id = c.academic_year_id
JOIN subjects s ON s.id = c.subject_id
JOIN departments d ON d.id = s.department_id
LEFT JOIN class_enrollment ce ON ce.class_id = c.id
LEFT JOIN attendance a ON a.enrollment_id = ce.id
GROUP BY c.id;

CREATE OR REPLACE VIEW vw_student_marks_summary AS
SELECT
  st.id AS student_id,
  st.enrollment_number,
  u.name AS student_name,
  d.code AS department_code,
  ay.year AS academic_year,
  c.semester,
  COUNT(m.id) AS subjects_evaluated,
  ROUND(AVG(m.total_marks), 2) AS average_marks,
  ROUND(SUM(m.total_marks * s.credits) / NULLIF(SUM(s.credits), 0), 2) AS weighted_average_marks,
  ROUND(SUM(gs.grade_point * s.credits) / NULLIF(SUM(s.credits), 0), 2) AS calculated_cgpa,
  SUM(m.total_marks < 40) AS failing_subjects,
  CASE
    WHEN AVG(m.total_marks) >= 85 THEN 'Top Performer'
    WHEN AVG(m.total_marks) >= 70 THEN 'Above Average'
    WHEN AVG(m.total_marks) >= 55 THEN 'Average'
    WHEN AVG(m.total_marks) >= 40 THEN 'Weak'
    ELSE 'Failing'
  END AS performance_band
FROM marks m
JOIN grading_scales gs ON gs.id = m.grade_id
JOIN class_enrollment ce ON ce.id = m.enrollment_id
JOIN students st ON st.id = ce.student_id
JOIN users u ON u.id = st.user_id
JOIN departments d ON d.id = st.department_id
JOIN classes c ON c.id = ce.class_id
JOIN subjects s ON s.id = c.subject_id
JOIN academic_years ay ON ay.id = c.academic_year_id
GROUP BY st.id, ay.year, c.semester;

CREATE OR REPLACE VIEW vw_subject_performance AS
SELECT
  s.id AS subject_id,
  s.code AS subject_code,
  s.name AS subject_name,
  d.code AS department_code,
  ay.year AS academic_year,
  c.semester,
  c.section,
  COUNT(m.id) AS evaluated_students,
  ROUND(AVG(m.internal_marks), 2) AS avg_internal_marks,
  ROUND(AVG(m.external_marks), 2) AS avg_external_marks,
  ROUND(AVG(m.total_marks), 2) AS avg_total_marks,
  MIN(m.total_marks) AS lowest_marks,
  MAX(m.total_marks) AS highest_marks,
  ROUND(SUM(m.total_marks >= 40) * 100.0 / NULLIF(COUNT(m.id), 0), 2) AS pass_percentage,
  SUM(m.total_marks >= 85) AS top_performers,
  SUM(m.total_marks < 40) AS failing_students
FROM marks m
JOIN class_enrollment ce ON ce.id = m.enrollment_id
JOIN classes c ON c.id = ce.class_id
JOIN subjects s ON s.id = c.subject_id
JOIN departments d ON d.id = s.department_id
JOIN academic_years ay ON ay.id = c.academic_year_id
GROUP BY c.id;

CREATE OR REPLACE VIEW vw_dashboard_kpis AS
SELECT
  (SELECT COUNT(*) FROM students WHERE status = 'active') AS active_students,
  (SELECT COUNT(*) FROM teachers WHERE is_active = TRUE) AS active_teachers,
  (SELECT COUNT(*) FROM subjects WHERE is_active = TRUE) AS active_subjects,
  (SELECT COUNT(*) FROM classes WHERE is_active = TRUE) AS active_classes,
  (SELECT ROUND(AVG(attendance_percentage), 2) FROM vw_student_attendance_summary) AS avg_attendance_percentage,
  (SELECT ROUND(AVG(average_marks), 2) FROM vw_student_marks_summary) AS avg_marks,
  (SELECT ROUND(AVG(cgpa), 2) FROM students WHERE status = 'active') AS avg_cgpa;

CREATE OR REPLACE VIEW vw_at_risk_students AS
SELECT
  sp.student_id,
  sp.enrollment_number,
  sp.name AS student_name,
  sp.department_code,
  sp.current_semester,
  COALESCE(att.attendance_percentage, 0) AS attendance_percentage,
  COALESCE(ms.average_marks, 0) AS average_marks,
  sp.cgpa,
  CASE
    WHEN COALESCE(att.attendance_percentage, 0) < 50 OR COALESCE(ms.average_marks, 0) < 40 OR sp.cgpa < 5.0 THEN 'High'
    WHEN COALESCE(att.attendance_percentage, 0) < 65 OR COALESCE(ms.average_marks, 0) < 55 OR sp.cgpa < 5.5 THEN 'Medium'
    ELSE 'Low'
  END AS risk_level
FROM vw_student_profile sp
LEFT JOIN (
  SELECT student_id, AVG(attendance_percentage) AS attendance_percentage
  FROM vw_student_attendance_summary
  GROUP BY student_id
) att ON att.student_id = sp.student_id
LEFT JOIN (
  SELECT student_id, AVG(average_marks) AS average_marks
  FROM vw_student_marks_summary
  GROUP BY student_id
) ms ON ms.student_id = sp.student_id
WHERE COALESCE(att.attendance_percentage, 0) < 65
   OR COALESCE(ms.average_marks, 0) < 55
   OR sp.cgpa < 5.5;
