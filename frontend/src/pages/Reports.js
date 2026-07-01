import React, { useState, useEffect, useCallback } from 'react';
import { pdfService, reportService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Reports = () => {
  const [report, setReport] = useState(null);
  const [semester, setSemester] = useState(1);
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const fetchReport = useCallback(async (selectedClassId) => {
    try {
      setLoading(true);
      let response;
      if (user.role === 'admin') {
        response = await reportService.getInstitutionReport();
      } else if (user.role === 'student') {
        response = await reportService.getStudentReport(user.id);
      } else if (user.role === 'teacher') {
        if (!selectedClassId) {
          setError('Enter a class ID to fetch the report');
          setReport(null);
          setLoading(false);
          return;
        }
        response = await reportService.getClassReport(selectedClassId);
      }
      setReport(response.data);
      setError('');
    } catch (err) {
      setError('Failed to fetch report');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'teacher') {
      fetchReport();
    } else {
      setLoading(false);
    }
  }, [user, fetchReport]);

  const downloadReport = () => {
    const element = document.createElement('a');
    const file = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = `report-${new Date().getTime()}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadPdf = async () => {
    try {
      let response;
      if (user.role === 'student') {
        response = await pdfService.downloadStudentGrades(user.id, semester);
      }

      if (!response) {
        setError('PDF download is not available for this role.');
        return;
      }

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report_${user.id}_${semester}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      setError('Failed to download PDF report.');
    }
  };

  if (loading) return <div className="p-8">Loading report...</div>;

  return (
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          {user.role === 'student' && (
            <div className="mt-3 flex flex-wrap gap-3 items-center">
              <label className="text-sm font-medium text-text-secondary">Semester:</label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="select-base"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={downloadReport} className="button-primary">
            Download Report
          </button>
          {user.role === 'student' && (
            <button onClick={downloadPdf} className="button-secondary">
              Download PDF
            </button>
          )}
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'admin' && report?.institution_statistics && (
        <div className="card-grid mb-8">
          <div className="card-summary">
            <h3>Total Students</h3>
            <p>{report.institution_statistics.total_students}</p>
          </div>
          <div className="card-summary">
            <h3>Total Teachers</h3>
            <p>{report.institution_statistics.total_teachers}</p>
          </div>
          <div className="card-summary">
            <h3>Total Subjects</h3>
            <p>{report.institution_statistics.total_subjects}</p>
          </div>
          <div className="card-summary">
            <h3>Average GPA</h3>
            <p>{report.institution_statistics.average_gpa}</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <div className="card-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Teacher Class Report</h2>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4">
            <input
              type="text"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Class ID"
              className="input-base"
            />
            <button onClick={() => fetchReport(classId)} className="button-primary">
              Load Class Report
            </button>
          </div>
        </div>
      )}

      {user.role === 'student' && report?.academic_performance && (
        <div className="card-grid mb-8">
          <div className="card-summary">
            <h3>Current GPA</h3>
            <p>{report.academic_performance.gpa}</p>
          </div>
          <div className="card-summary">
            <h3>Total Credits</h3>
            <p>{report.academic_performance.total_credits}</p>
          </div>
          <div className="card-summary">
            <h3>Average Score</h3>
            <p>{report.academic_performance.average_score}</p>
          </div>
        </div>
      )}

      {report ? (
        <div className="card-panel">
          <h2 className="text-2xl font-semibold mb-4">Details</h2>

          {report.academic_performance ? (
            <div className="section-grid">
              <div className="card-panel">
                <h3 className="text-lg font-semibold mb-3">Attendance</h3>
                <div className="card-grid">
                  <div className="card-summary">
                    <h4 className="text-sm">Total Days</h4>
                    <p>{report.attendance?.total_days ?? 'N/A'}</p>
                  </div>
                  <div className="card-summary">
                    <h4 className="text-sm">Days Present</h4>
                    <p>{report.attendance?.present_days ?? 'N/A'}</p>
                  </div>
                  <div className="card-summary">
                    <h4 className="text-sm">Attendance %</h4>
                    <p>{report.attendance?.attendance_percentage ?? 'N/A'}%</p>
                  </div>
                </div>
              </div>

              <div className="card-panel">
                <h3 className="text-lg font-semibold mb-3">Marks</h3>
                {report.marks?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="table-card">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Code</th>
                          <th>Credits</th>
                          <th>Semester</th>
                          <th>Marks</th>
                          <th>Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.marks.map((m, idx) => (
                          <tr key={idx}>
                            <td>{m.subject_name || m.name || '—'}</td>
                            <td>{m.subject_code || m.code || '—'}</td>
                            <td>{m.credits ?? '—'}</td>
                            <td>{m.semester ?? '—'}</td>
                            <td>{m.total_marks ?? '—'}</td>
                            <td>{m.grade ?? m.grade_point ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-text-muted">No marks available.</p>
                )}
              </div>
            </div>
          ) : report.marks ? (
            <div>
              <h3 className="text-lg font-semibold mb-3">Class Marks</h3>
              {report.marks?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="table-card">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Subject</th>
                        <th>Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.marks.map((m, idx) => (
                        <tr key={idx}>
                          <td>{m.student_name || m.student_id}</td>
                          <td>{m.subject_name || m.name}</td>
                          <td>{m.total_marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-muted">No marks found for this class.</p>
              )}
            </div>
          ) : (
            <pre className="bg-surface-muted p-4 rounded-lg overflow-auto">
              {JSON.stringify(report, null, 2)}
            </pre>
          )}
        </div>
      ) : (
        <div className="card-panel">
          <p className="text-text-muted">No report loaded yet. Select a class ID if you are a teacher.</p>
        </div>
      )}
    </div>
  );
};

export default Reports;
