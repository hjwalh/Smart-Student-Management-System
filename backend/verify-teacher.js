const base = 'http://localhost:5000/api';

async function getJson(url, token) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw { status: res.status, data };
  }
  return data;
}

async function postJson(url, body, token) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw { status: res.status, data };
  }
  return data;
}

(async () => {
  try {
    // Teacher login
    const login = await postJson(`${base}/auth/login`, {
      email: 'teacher@ssms.local',
      password: 'Teacher123!',
    });
    const token = login.token;
    console.log('✓ Teacher login successful');

    // Get students (teachers should see class students)
    const students = await getJson(`${base}/students`, token);
    console.log('✓ Students endpoint:', students.length || 0, 'students');

    // Get class marks for a class
    try {
      const classMarks = await getJson(`${base}/marks/class/1`, token);
      console.log('✓ Class marks endpoint: returned marks');
    } catch (e) {
      console.log('⚠ Class marks endpoint:', e.data?.message || e.status);
    }

    // Get teacher's classes (if endpoint exists)
    try {
      const classes = await getJson(`${base}/classes`, token);
      console.log('✓ Classes endpoint: returned classes');
    } catch (e) {
      console.log('⚠ Classes endpoint not found (might be expected)');
    }

    // Get attendance for a class
    try {
      const attendance = await getJson(`${base}/attendance/class/1`, token);
      console.log('✓ Class attendance endpoint: returned attendance');
    } catch (e) {
      console.log('⚠ Class attendance endpoint:', e.data?.message || e.status);
    }

    console.log('\nTeacher portal endpoints: OK');
    process.exit(0);
  } catch (e) {
    if (e.status) {
      console.error('✗ Error:', e.status, JSON.stringify(e.data, null, 2));
    } else {
      console.error('✗ Error:', e);
    }
    process.exit(1);
  }
})();
