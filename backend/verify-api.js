const base = 'http://localhost:5000/api';

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw { status: res.status, data };
  }
  return data;
}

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

(async () => {
  try {
    const login = await postJson(`${base}/auth/login`, {
      email: 'student@ssms.local',
      password: 'Student123!',
    });
    console.log('LOGIN OK');

    const token = login.token;
    const marks = await getJson(`${base}/marks/student/19`, token);
    console.log('MARKS', JSON.stringify(marks, null, 2));

    const report = await getJson(`${base}/reports/student-report/19`, token);
    console.log('REPORT', JSON.stringify(report.academic_performance, null, 2));
    process.exit(0);
  } catch (e) {
    if (e.status) {
      console.error('ERROR', e.status, JSON.stringify(e.data, null, 2));
    } else {
      console.error('ERROR', e);
    }
    process.exit(1);
  }
})();