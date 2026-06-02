import React, { useState, useEffect } from 'react';
import { pdfService, reportService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Reports = () => {
  const [report, setReport] = useState(null);
  const [semester, setSemester] = useState(1);
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'teacher') {
      fetchReport();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchReport = async (selectedClassId) => {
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
  };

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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Reports & Analytics</h1>
          {user.role === 'student' && (
            <div className="mt-3 flex flex-wrap gap-3 items-center">
              <label className="text-sm font-medium text-gray-700">Semester:</label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="px-4 py-2 border border-gray-300 rounded-lg"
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
        <div className="flex gap-3">
          <button
            onClick={downloadReport}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            Download Report
          </button>
          {user.role === 'student' && (
            <button
              onClick={downloadPdf}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Download PDF
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {user.role === 'admin' && report?.institution_statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Total Students</h3>
            <p className="text-4xl font-bold text-blue-600">{report.institution_statistics.total_students}</p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Total Teachers</h3>
            <p className="text-4xl font-bold text-green-600">{report.institution_statistics.total_teachers}</p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Total Subjects</h3>
            <p className="text-4xl font-bold text-purple-600">{report.institution_statistics.total_subjects}</p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Average GPA</h3>
            <p className="text-4xl font-bold text-orange-600">{report.institution_statistics.average_gpa}</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Teacher Class Report</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Class ID"
              className="px-4 py-2 border border-gray-300 rounded-lg"
            />
            <button
              onClick={() => fetchReport(classId)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Load Class Report
            </button>
          </div>
        </div>
      )}

      {user.role === 'student' && report?.academic_performance && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Current GPA</h3>
            <p className="text-4xl font-bold text-blue-600">{report.academic_performance.gpa}</p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Total Credits</h3>
            <p className="text-4xl font-bold text-green-600">{report.academic_performance.total_credits}</p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-gray-600 font-semibold mb-2">Average Score</h3>
            <p className="text-4xl font-bold text-purple-600">{report.academic_performance.average_score}</p>
          </div>
        </div>
      )}

      {report ? (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Details</h2>
          <pre className="bg-gray-100 p-4 rounded-lg overflow-auto">
            {JSON.stringify(report, null, 2)}
          </pre>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <p className="text-gray-600">No report loaded yet. Select a class ID if you are a teacher.</p>
        </div>
      )}
    </div>
  );
};

export default Reports;
