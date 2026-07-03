const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'ssms';

function isIgnorableSqlError(error) {
  const ignorableCodes = [
    'ER_DB_CREATE_EXISTS',
    'ER_TABLE_EXISTS_ERROR',
    'ER_DUP_KEYNAME',
    'ER_DUP_KEY',
    'ER_DUP_ENTRY',
    'ER_CANT_CREATE_TABLE',
  ];

  return (
    ignorableCodes.includes(error.code) ||
    /already exists/.test(error.message) ||
    /Duplicate key name/.test(error.message)
  );
}

async function executeSqlFile(connection, filePath) {
  let sql = fs.readFileSync(filePath, 'utf8');
  sql = sql.replace(/^\s*DROP DATABASE IF EXISTS .*?;\s*$/m, '');
  const escapedDbName = DB_NAME.replace(/`/g, '``');
  // Only rewrite the database name where it identifies the schema (CREATE
  // DATABASE / USE statements). A blanket \bssms\b replace also corrupts
  // string literals such as seeded email addresses (e.g. admin@ssms.com).
  sql = sql
    .replace(/(CREATE\s+DATABASE\s+(?:IF\s+NOT\s+EXISTS\s+)?)`?ssms`?/gi, `$1\`${escapedDbName}\``)
    .replace(/(\bUSE\s+)`?ssms`?/gi, `$1\`${escapedDbName}\``);

  const statements = sql
    .split(/;\s*\n/)
    .map((stmt) => stmt.trim())
    .filter(Boolean);

  for (const statement of statements) {
    try {
      await connection.query(statement);
    } catch (error) {
      if (isIgnorableSqlError(error)) {
        console.log('Skipping existing object or duplicate statement:', error.message.split('\n')[0]);
        continue;
      }
      throw error;
    }
  }
}

async function initializeDatabase() {
  const connection = await mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
  });

  const defaultSchema = path.join(__dirname, '..', 'database', 'improved-schema.sql');
  const legacySchema = path.join(__dirname, '..', 'database', 'schema.sql');
  const schemaPath = fs.existsSync(defaultSchema) ? defaultSchema : legacySchema;

  console.log(`Initializing database schema using: ${path.basename(schemaPath)}`);
  await executeSqlFile(connection, schemaPath);
  await connection.end();
  console.log('Database schema initialized.');
}

async function seedUsers() {
  const pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  const [existingUserCountRows] = await pool.query('SELECT COUNT(*) AS count FROM users');
  const existingUserCount = existingUserCountRows[0].count;
  if (existingUserCount > 0) {
    console.log(`Existing user records detected (${existingUserCount}); skipping sample user seeding.`);
    await pool.end();
    return;
  }

  const users = [
    {
      email: 'admin@ssms.local',
      name: 'Admin User',
      role: 'admin',
      password: 'Admin123!',
    },
    {
      email: 'teacher@ssms.local',
      name: 'Teacher User',
      role: 'teacher',
      password: 'Teacher123!',
      profile: {
        employee_id: 'EMP-1001',
        department: 'Mathematics',
        qualification: 'M.Sc. Mathematics',
        specialization: 'Algebra',
      },
    },
    {
      email: 'student@ssms.local',
      name: 'Student User',
      role: 'student',
      password: 'Student123!',
      profile: {
        enrollment_number: 'ENR-2026-001',
        date_of_birth: '2008-05-24',
        phone: '555-0101',
        address: '123 Main St, Example City',
        semester: 1,
      },
    },
  ];

  for (const user of users) {
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [user.email]);
    let userId;

    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
      console.log(`User already exists: ${user.email} (id ${userId})`);
    } else {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const [result] = await pool.query(
        'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
        [user.email, hashedPassword, user.name, user.role]
      );
      userId = result.insertId;
      console.log(`Inserted user: ${user.email} (id ${userId})`);
    }

    if (user.role === 'teacher') {
      const [existingTeacher] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [userId]);
      if (existingTeacher.length === 0) {
        // Ensure department exists and get its id
        let departmentId = null;
        if (user.profile && user.profile.department) {
          const deptName = user.profile.department;
          // Try to find a department by name
          const [existingDept] = await pool.query('SELECT id FROM departments WHERE name = ? LIMIT 1', [deptName]);
          if (existingDept.length > 0) {
            departmentId = existingDept[0].id;
          } else {
            // Insert a new department (code derived from name)
            const code = deptName.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 20);
            const [deptResult] = await pool.query(
              'INSERT INTO departments (code, name, description) VALUES (?, ?, ?)',
              [code, deptName, null]
            );
            departmentId = deptResult.insertId;
            console.log(`Created department '${deptName}' (id ${departmentId})`);
          }
        }

        await pool.query(
          'INSERT INTO teachers (user_id, employee_id, department_id, qualification, specialization, experience_years, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            userId,
            user.profile.employee_id,
            departmentId,
            user.profile.qualification,
            user.profile.specialization,
            user.profile.experience_years || 0,
            true,
          ]
        );
        console.log(`Created teacher profile for ${user.email}`);
      } else {
        console.log(`Teacher profile already exists for ${user.email}`);
      }
    }

    if (user.role === 'student') {
      const [existingStudent] = await pool.query('SELECT id FROM students WHERE user_id = ?', [userId]);
      if (existingStudent.length === 0) {
        const course = (user.profile && user.profile.course) ? user.profile.course : 'Undeclared';
        await pool.query(
          'INSERT INTO students (user_id, enrollment_number, course, date_of_birth, phone, address, semester) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            userId,
            user.profile.enrollment_number,
            course,
            user.profile.date_of_birth,
            user.profile.phone,
            user.profile.address,
            user.profile.semester,
          ]
        );
        console.log(`Created student profile for ${user.email}`);
      } else {
        console.log(`Student profile already exists for ${user.email}`);
      }
    }
  }

  await pool.end();
}

async function seedAcademicData() {
  const pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  try {
    const [existingClassRows] = await pool.query('SELECT COUNT(*) AS count FROM classes');
    if (existingClassRows[0].count > 0) {
      console.log('Existing academic records detected; skipping sample academic seeding.');
      return;
    }
    const [studentRows] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', ['student@ssms.local']);
    const [teacherRows] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', ['teacher@ssms.local']);

    if (studentRows.length === 0 || teacherRows.length === 0) {
      console.log('Sample student or teacher account not found; skipping academic seed data.');
      return;
    }

    const studentId = studentRows[0].id;
    const teacherId = teacherRows[0].id;

    const [cols] = await pool.query('SHOW COLUMNS FROM subjects');
    const colNames = (cols || []).map((c) => c.Field);
    const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');
    const subjectColumns = useImproved ? 'subject_name AS name, subject_code AS code' : 'name, code';
    const [subjects] = await pool.query(`SELECT id, credits, ${subjectColumns} FROM subjects LIMIT 4`);
    if (subjects.length === 0) {
      console.log('No subjects found; skipping academic seed data.');
      return;
    }

    let classId;
    const [existingClass] = await pool.query('SELECT id FROM classes WHERE teacher_id = ? LIMIT 1', [teacherId]);
    if (existingClass.length > 0) {
      classId = existingClass[0].id;
    } else {
      const [createdClass] = await pool.query(
        'INSERT INTO classes (name, code, teacher_id, subject_id, semester, academic_year, room_number, schedule_days, schedule_time, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'Introduction to Mathematics',
          `CLS-${Date.now() % 100000}`,
          teacherId,
          subjects[0].id,
          1,
          new Date().getFullYear(),
          'A101',
          'Mon/Wed/Fri',
          '09:00-10:00',
          true,
        ]
      );
      classId = createdClass.insertId;
    }

    await pool.query('INSERT IGNORE INTO class_enrollment (student_id, class_id) VALUES (?, ?)', [studentId, classId]);

    const attendanceDates = [];
    for (let i = 5; i >= 1; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      attendanceDates.push(date.toISOString().split('T')[0]);
    }

    const attendanceStatuses = ['Present', 'Absent', 'Late', 'Present', 'Excused'];
    for (let i = 0; i < attendanceDates.length; i += 1) {
      await pool.query(
        'INSERT IGNORE INTO attendance (student_id, class_id, attendance_date, status, marked_by) VALUES (?, ?, ?, ?, ?)',
        [studentId, classId, attendanceDates[i], attendanceStatuses[i], teacherId]
      );
    }

    const sampleMarks = [
      { internal: 82, external: 88, semester: 1 },
      { internal: 76, external: 69, semester: 1 },
      { internal: 91, external: 94, semester: 1 },
      { internal: 84, external: 79, semester: 1 },
    ];

    for (let i = 0; i < sampleMarks.length && i < subjects.length; i += 1) {
      const subject = subjects[i];
      const mark = sampleMarks[i];
      await pool.query(
        'INSERT IGNORE INTO marks (student_id, subject_id, class_id, semester, internal_marks, external_marks) VALUES (?, ?, ?, ?, ?, ?)',
        [studentId, subject.id, classId, mark.semester, mark.internal, mark.external]
      );
    }

    const [marksRows] = await pool.query(
      'SELECT m.total_marks, s.credits FROM marks m JOIN subjects s ON m.subject_id = s.id WHERE m.student_id = ?',
      [studentId]
    );

    let totalCredits = 0;
    let totalPoints = 0;
    const gradeScale = [
      { minScore: 90, points: 4.0 },
      { minScore: 85, points: 3.9 },
      { minScore: 80, points: 3.7 },
      { minScore: 75, points: 3.3 },
      { minScore: 70, points: 3.0 },
      { minScore: 65, points: 2.7 },
      { minScore: 60, points: 2.3 },
      { minScore: 55, points: 2.0 },
      { minScore: 50, points: 1.7 },
      { minScore: 40, points: 1.0 },
      { minScore: 0, points: 0.0 },
    ];

    marksRows.forEach((mark) => {
      const grade = gradeScale.find((g) => mark.total_marks >= g.minScore);
      const points = grade ? grade.points : 0;
      totalPoints += points * mark.credits;
      totalCredits += mark.credits;
    });

    const cgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;
    await pool.query('UPDATE students SET cgpa = ? WHERE user_id = ?', [cgpa, studentId]);
    console.log(`Seeded academic marks and attendance for student@ssms.local (CGPA: ${cgpa}).`);
  } catch (err) {
    console.error('Academic seed failed:', err.message);
  } finally {
    await pool.end();
  }
}

async function seedBulkData() {
  // Bulk seed additional students if the total is low
  try {
    const connection = await mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
    });

    const [rows] = await connection.query('SELECT COUNT(*) as cnt FROM students');
    const currentStudents = rows[0].cnt || 0;
    const desiredTotal = 100;

    if (currentStudents < desiredTotal) {
      console.log(`Seeding additional students to reach ${desiredTotal} total...`);
      const toCreate = desiredTotal - currentStudents;

      const sampleFirst = ['Aarav','Riya','Vivaan','Diya','Krish','Anaya','Yash','Kavya','Aryan','Mihika','Ishaan','Sara','Neel','Tara','Samar','Naina','Aditya','Leena','Rohan','Simran','Kavya','Kabir','Meera','Zara','Arjun'];
      const sampleLast = ['Patel','Shah','Mehta','Joshi','Desai','Trivedi','Modi','Jain','Agarwal','Rao','Singh','Kumar','Gupta','Reddy','Verma'];

      for (let i = 1; i <= toCreate; i++) {
        const idx = currentStudents + i;
        const first = sampleFirst[(idx - 1) % sampleFirst.length];
        const last = sampleLast[(idx - 1) % sampleLast.length];
        const email = `${first.toLowerCase()}.${last.toLowerCase()}${idx}@students.local`;
        // Ensure we don't duplicate existing users
        const [existing] = await connection.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
        let uid;
        if (existing.length > 0) {
          uid = existing[0].id;
        } else {
          const hashed = await bcrypt.hash('Student123!', 10);
          const displayName = `${first} ${last}`;
          const [res] = await connection.query('INSERT INTO users (email, password, name, role, is_active) VALUES (?, ?, ?, ?, ?)', [email, hashed, displayName, 'student', true]);
          uid = res.insertId;
        }

        // Create student profile if not exists
        const [stu] = await connection.query('SELECT id FROM students WHERE user_id = ? LIMIT 1', [uid]);
        if (stu.length === 0) {
          const enrollment = `ENR-2026-${String(idx).padStart(4, '0')}`;
          const course = 'General Studies';
          const dob = '2008-01-01';
          const phone = `555-${1000 + idx}`;
          const address = 'Seeded Student Address';
          const semester = (idx % 8) + 1;

          await connection.query(
            'INSERT INTO students (user_id, enrollment_number, course, date_of_birth, phone, address, semester, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [uid, enrollment, course, dob, phone, address, semester, true]
          );
        }
      }

      // Update user names to realistic names if placeholder
      try {
        const sampleFirst = ['Aarav','Riya','Vivaan','Diya','Krish','Anaya','Yash','Kavya','Aryan','Mihika','Ishaan','Sara','Neel','Tara','Samar','Naina','Aditya','Leena','Rohan','Simran'];
        for (let i = 1; i <= toCreate; i++) {
          const idx = currentStudents + i;
          const email = `student${idx}@ssms.local`;
          const name = `${sampleFirst[(idx - 1) % sampleFirst.length]} ${['Patel','Shah','Mehta','Joshi','Desai','Trivedi','Modi','Jain','Agarwal','Rao'][(idx - 1) % 10]}`;
          const [u] = await connection.query('SELECT id, name FROM users WHERE email = ? LIMIT 1', [email]);
          if (u.length > 0) {
            await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, u[0].id]);
          }
        }
      } catch (nameErr) {
        console.error('Failed to update student names:', nameErr.message);
      }

      console.log('Bulk student seeding complete.');
    }

    await connection.end();
  } catch (err) {
    console.error('Bulk seeding failed:', err.message);
  }

  // Bulk seed teachers if low
  try {
    const connection = await mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
    });

    const [trows] = await connection.query('SELECT COUNT(*) as cnt FROM teachers');
    const currentTeachers = trows[0].cnt || 0;
    const desiredTeachers = 20;

    if (currentTeachers < desiredTeachers) {
      console.log(`Seeding additional teachers to reach ${desiredTeachers} total...`);
      const toCreate = desiredTeachers - currentTeachers;

      const teacherFirst = ['Rajesh','Anita','Kunal','Sneha','Vivek','Meera','Sunil','Pooja','Anil','Neeta','Kiran','Manisha','Siddharth','Priya','Sameer','Divya','Rakesh','Bhavna','Harish','Lakshmi'];
      const teacherLast = ['Sharma','Patel','Mehta','Joshi','Shah','Nair','Gupta','Reddy','Verma','Singh','Kumar','Desai','Agarwal','Kapoor','Rao','Iyer','Bose','Thomas','Ghosh','Chopra'];

      for (let i = 1; i <= toCreate; i++) {
        const idx = currentTeachers + i;
        const first = teacherFirst[(idx - 1) % teacherFirst.length];
        const last = teacherLast[(idx - 1) % teacherLast.length];
        const email = `${first.toLowerCase()}.${last.toLowerCase()}${idx}@teachers.local`;
        const [existing] = await connection.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
        let uid;
        if (existing.length > 0) {
          uid = existing[0].id;
        } else {
          const hashed = await bcrypt.hash('Teacher123!', 10);
          const displayName = `${first} ${last}`;
          const [res] = await connection.query('INSERT INTO users (email, password, name, role, is_active) VALUES (?, ?, ?, ?, ?)', [email, hashed, displayName, 'teacher', true]);
          uid = res.insertId;
        }

        const [texist] = await connection.query('SELECT id FROM teachers WHERE user_id = ? LIMIT 1', [uid]);
        if (texist.length === 0) {
          // assign a random department if exists or null
          const [depts] = await connection.query('SELECT id FROM departments');
          const deptId = depts.length > 0 ? depts[idx % depts.length].id : null;
          await connection.query('INSERT INTO teachers (user_id, employee_id, department_id, qualification, specialization, experience_years, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)', [uid, `EMP-${2000 + idx}`, deptId, 'M.Ed', 'General', Math.floor(Math.random() * 10) + 1, true]);
        }
      }

      // Update teacher names to realistic faculty names
      try {
        // Additional normalization: ensure display names for teachers follow Dr./Prof. pattern when appropriate
        for (let i = 1; i <= toCreate; i++) {
          const idx = currentTeachers + i;
          const first = teacherFirst[(idx - 1) % teacherFirst.length];
          const last = teacherLast[(idx - 1) % teacherLast.length];
          const email = `${first.toLowerCase()}.${last.toLowerCase()}${idx}@teachers.local`;
          const title = idx % 3 === 0 ? 'Dr.' : (idx % 5 === 0 ? 'Prof.' : '');
          const name = title ? `${title} ${first} ${last}` : `${first} ${last}`;
          const [u] = await connection.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
          if (u.length > 0) {
            await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, u[0].id]);
          }
        }
      } catch (tNameErr) {
        console.error('Failed to update teacher names:', tNameErr.message);
      }

      console.log('Bulk teacher seeding complete.');
    }

    await connection.end();
  } catch (err) {
    console.error('Bulk teacher seeding failed:', err.message);
  }

  // Bulk seed subjects if low
  try {
    const connection = await mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
    });

    const [srows] = await connection.query('SELECT COUNT(*) as cnt FROM subjects');
    const currentSubjects = srows[0].cnt || 0;
    const desiredSubjects = 20;

    if (currentSubjects < desiredSubjects) {
      console.log(`Seeding additional subjects to reach ${desiredSubjects} total...`);
      const toCreate = desiredSubjects - currentSubjects;

      const sampleSubjects = ['Mathematics', 'English', 'Physics', 'Chemistry', 'Biology', 'History', 'Geography', 'Computer Science', 'Economics', 'Civics', 'Art', 'Physical Education', 'Statistics', 'Psychology', 'Sociology', 'Philosophy', 'Accounting', 'Business Studies', 'Environmental Science', 'Music'];

      // detect schema variant (improved-schema uses subject_name/subject_code)
      const [cols] = await connection.query("SHOW COLUMNS FROM subjects");
      const colNames = (cols || []).map((c) => c.Field);
      const useImproved = colNames.includes('subject_name') && colNames.includes('subject_code');

      for (let i = 0; i < toCreate; i++) {
        const name = sampleSubjects[(currentSubjects + i) % sampleSubjects.length] + (Math.floor((currentSubjects + i) / sampleSubjects.length) || '');
        const code = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 12) + '_' + (currentSubjects + i + 1);
        // pick a department id if available
        const [depts] = await connection.query('SELECT id FROM departments');
        const deptId = depts.length > 0 ? depts[(currentSubjects + i) % depts.length].id : null;
        const credits = 3;
        const semesterVal = ((currentSubjects + i) % 8) + 1;

        try {
          if (useImproved) {
            await connection.query('INSERT INTO subjects (subject_name, subject_code, semester, credits, max_marks, department_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)', [name, code, semesterVal, credits, 100, deptId, true]);
          } else {
            await connection.query('INSERT INTO subjects (name, code, department_id, credits, semester, is_active) VALUES (?, ?, ?, ?, ?, ?)', [name, code, deptId, credits, semesterVal, true]);
          }
        } catch (insErr) {
          console.error('Failed to insert subject', name, insErr.message);
        }
      }

      console.log('Bulk subject seeding complete.');
    }

    await connection.end();
  } catch (err) {
    console.error('Bulk subject seeding failed:', err.message);
  }

  // Normalize existing student and teacher user names (handle earlier placeholder names)
  try {
    const connection = await mysql.createConnection({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
    });

    // Students
    const [studentUsers] = await connection.query("SELECT id, email, name FROM users WHERE role = 'student'");
    const sampleFirst = ['Aarav','Riya','Vivaan','Diya','Krish','Anaya','Yash','Kavya','Aryan','Mihika','Ishaan','Sara','Neel','Tara','Samar','Naina','Aditya','Leena','Rohan','Simran'];
    const sampleLast = ['Patel','Shah','Mehta','Joshi','Desai','Trivedi','Modi','Jain','Agarwal','Rao'];
    for (let i = 0; i < studentUsers.length; i++) {
      const u = studentUsers[i];
      // Only update placeholder names like 'Student' or empty
      if (!u.name || /^student\b/i.test(u.name) || /student\d+@/i.test(u.email)) {
        const name = `${sampleFirst[i % sampleFirst.length]} ${sampleLast[i % sampleLast.length]}`;
        await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, u.id]);
      }
    }

    // Teachers
    const [teacherUsers] = await connection.query("SELECT id, email, name FROM users WHERE role = 'teacher'");
    const teacherNames = ['Dr. Rajesh Sharma','Prof. Anita Patel','Dr. Kunal Mehta','Prof. Sneha Joshi','Dr. Vivek Shah','Dr. Meera Nair','Prof. Sunil Gupta','Dr. Pooja Reddy','Prof. Anil Verma','Dr. Neeta Singh'];
    for (let i = 0; i < teacherUsers.length; i++) {
      const u = teacherUsers[i];
      if (!u.name || /^teacher\b/i.test(u.name) || /teacher\d+@/i.test(u.email)) {
        const name = teacherNames[i % teacherNames.length];
        await connection.query('UPDATE users SET name = ? WHERE id = ?', [name, u.id]);
      }
    }

    await connection.end();
  } catch (normErr) {
    console.error('Failed to normalize user names:', normErr.message);
  }
}

async function main() {
  await initializeDatabase();
  await seedUsers();
  await seedAcademicData();
  await seedBulkData();
  console.log('Database initialization complete.');
}

main().catch((error) => {
  console.error('Failed to initialize database:', error.message);
  process.exit(1);
});
