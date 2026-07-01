-- =========================================================
-- SSMS data quality and referential integrity validation
-- Run after loading production-schema.sql and generated_seed.sql.
-- Expected result for issue_count columns is 0 unless noted.
-- =========================================================

USE ssms;

-- Duplicate checks
SELECT 'duplicate_user_emails' AS check_name, COUNT(*) AS issue_count
FROM (SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1) x;

SELECT 'duplicate_user_phones' AS check_name, COUNT(*) AS issue_count
FROM (SELECT phone FROM users WHERE phone IS NOT NULL GROUP BY phone HAVING COUNT(*) > 1) x;

SELECT 'duplicate_enrollment_numbers' AS check_name, COUNT(*) AS issue_count
FROM (SELECT enrollment_number FROM students GROUP BY enrollment_number HAVING COUNT(*) > 1) x;

SELECT 'duplicate_employee_ids' AS check_name, COUNT(*) AS issue_count
FROM (SELECT employee_id FROM teachers GROUP BY employee_id HAVING COUNT(*) > 1) x;

-- Missing required values
SELECT 'users_required_nulls' AS check_name, COUNT(*) AS issue_count
FROM users
WHERE name IS NULL OR email IS NULL OR password_hash IS NULL OR role IS NULL;

SELECT 'students_required_nulls' AS check_name, COUNT(*) AS issue_count
FROM students
WHERE user_id IS NULL OR enrollment_number IS NULL OR department_id IS NULL
   OR batch_year IS NULL OR current_semester IS NULL OR date_of_birth IS NULL
   OR gender IS NULL OR address IS NULL;

SELECT 'teachers_required_nulls' AS check_name, COUNT(*) AS issue_count
FROM teachers
WHERE user_id IS NULL OR employee_id IS NULL OR department_id IS NULL
   OR qualification IS NULL OR specialization IS NULL;

-- Orphan checks
SELECT 'student_user_orphans' AS check_name, COUNT(*) AS issue_count
FROM students s LEFT JOIN users u ON u.id = s.user_id
WHERE u.id IS NULL OR u.role <> 'student';

SELECT 'teacher_user_orphans' AS check_name, COUNT(*) AS issue_count
FROM teachers t LEFT JOIN users u ON u.id = t.user_id
WHERE u.id IS NULL OR u.role <> 'teacher';

SELECT 'enrollment_orphans' AS check_name, COUNT(*) AS issue_count
FROM class_enrollment ce
LEFT JOIN students st ON st.id = ce.student_id
LEFT JOIN classes c ON c.id = ce.class_id
WHERE st.id IS NULL OR c.id IS NULL;

SELECT 'attendance_orphans' AS check_name, COUNT(*) AS issue_count
FROM attendance a
LEFT JOIN class_enrollment ce ON ce.id = a.enrollment_id
WHERE ce.id IS NULL;

SELECT 'marks_orphans' AS check_name, COUNT(*) AS issue_count
FROM marks m
LEFT JOIN class_enrollment ce ON ce.id = m.enrollment_id
WHERE ce.id IS NULL;

-- Relationship consistency
SELECT 'class_teacher_department_mismatch' AS check_name, COUNT(*) AS issue_count
FROM classes c
JOIN teachers t ON t.id = c.teacher_id
JOIN subjects s ON s.id = c.subject_id
WHERE t.department_id <> s.department_id;

SELECT 'student_enrolled_outside_department' AS check_name, COUNT(*) AS issue_count
FROM class_enrollment ce
JOIN students st ON st.id = ce.student_id
JOIN classes c ON c.id = ce.class_id
JOIN subjects s ON s.id = c.subject_id
WHERE st.department_id <> s.department_id;

SELECT 'class_subject_semester_mismatch' AS check_name, COUNT(*) AS issue_count
FROM classes c
JOIN subjects s ON s.id = c.subject_id
WHERE c.semester <> s.semester;

-- Range validation
SELECT 'invalid_student_semester' AS check_name, COUNT(*) AS issue_count
FROM students
WHERE current_semester NOT BETWEEN 1 AND 8;

SELECT 'invalid_cgpa' AS check_name, COUNT(*) AS issue_count
FROM students
WHERE cgpa NOT BETWEEN 0 AND 10;

SELECT 'invalid_marks_ranges' AS check_name, COUNT(*) AS issue_count
FROM marks
WHERE internal_marks NOT BETWEEN 0 AND 40
   OR external_marks NOT BETWEEN 0 AND 60
   OR total_marks NOT BETWEEN 0 AND 100;

SELECT 'invalid_assignment_submission_marks' AS check_name, COUNT(*) AS issue_count
FROM assignment_submissions sub
JOIN assignments a ON a.id = sub.assignment_id
WHERE sub.marks_obtained IS NOT NULL
  AND (sub.marks_obtained < 0 OR sub.marks_obtained > a.max_marks);

-- Date validation
SELECT 'attendance_outside_academic_year' AS check_name, COUNT(*) AS issue_count
FROM attendance a
JOIN class_enrollment ce ON ce.id = a.enrollment_id
JOIN classes c ON c.id = ce.class_id
JOIN academic_years ay ON ay.id = c.academic_year_id
WHERE a.attendance_date NOT BETWEEN ay.starts_on AND ay.ends_on;

SELECT 'assignment_due_before_assigned' AS check_name, COUNT(*) AS issue_count
FROM assignments
WHERE due_on < assigned_on;

SELECT 'submission_before_assignment' AS check_name, COUNT(*) AS issue_count
FROM assignment_submissions sub
JOIN assignments a ON a.id = sub.assignment_id
WHERE sub.submitted_at IS NOT NULL AND DATE(sub.submitted_at) < a.assigned_on;

-- Attendance consistency and realism
SELECT 'attendance_duplicate_sessions' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT enrollment_id, attendance_date
  FROM attendance
  GROUP BY enrollment_id, attendance_date
  HAVING COUNT(*) > 1
) x;

SELECT 'attendance_unrealistic_100_or_0_percent_students' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT ce.student_id,
         AVG(CASE WHEN a.status IN ('Present','Late','Excused') THEN 1 ELSE 0 END) * 100 AS attendance_pct
  FROM attendance a
  JOIN class_enrollment ce ON ce.id = a.enrollment_id
  GROUP BY ce.student_id
  HAVING attendance_pct IN (0, 100)
) x;

-- Marks and grade consistency
SELECT 'marks_grade_mismatch' AS check_name, COUNT(*) AS issue_count
FROM marks m
JOIN grading_scales gs ON gs.id = m.grade_id
WHERE m.total_marks < gs.min_marks OR m.total_marks > gs.max_marks;

SELECT 'weak_attendance_top_marks_outliers' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT ce.student_id, AVG(CASE WHEN a.status IN ('Present','Late','Excused') THEN 1 ELSE 0 END) * 100 AS attendance_pct
  FROM attendance a JOIN class_enrollment ce ON ce.id = a.enrollment_id
  GROUP BY ce.student_id
) att
JOIN (
  SELECT ce.student_id, AVG(m.total_marks) AS avg_marks
  FROM marks m JOIN class_enrollment ce ON ce.id = m.enrollment_id
  GROUP BY ce.student_id
) mk ON mk.student_id = att.student_id
WHERE att.attendance_pct < 55 AND mk.avg_marks > 85;

-- Reporting coverage checks
SELECT 'classes_without_enrollments' AS check_name, COUNT(*) AS issue_count
FROM classes c
LEFT JOIN class_enrollment ce ON ce.class_id = c.id
WHERE ce.id IS NULL;

SELECT 'enrollments_without_attendance' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT ce.id
  FROM class_enrollment ce
  LEFT JOIN attendance a ON a.enrollment_id = ce.id
  WHERE ce.status = 'enrolled'
  GROUP BY ce.id
  HAVING COUNT(a.id) = 0
) x;

SELECT 'enrollments_without_marks' AS check_name, COUNT(*) AS issue_count
FROM (
  SELECT ce.id
  FROM class_enrollment ce
  LEFT JOIN marks m ON m.enrollment_id = ce.id
  WHERE ce.status IN ('enrolled','completed')
  GROUP BY ce.id
  HAVING COUNT(m.id) = 0
) x;
