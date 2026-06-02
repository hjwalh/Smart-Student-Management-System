import React, { useState, useEffect } from 'react';
import { marksService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Marks = () => {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [gpa, setGpa] = useState(null);
  const [summary, setSummary] = useState(null);
  const [formData, setFormData] = useState({
    student_id: '',
    subject_id: '',
    class_id: '',
    semester: 1,
    internal_marks: '',
    external_marks: '',
  });
  const { user } = useAuth();

  const fetchMarks = React.useCallback(async () => {
    try {
      setLoading(true);
      let response;
      if (user.role === 'student') {
        response = await marksService.getByStudent(user.id);
        setMarks(response.data.marks);
        setGpa(response.data.gpa);
        setSummary(calculateSummary(response.data.marks));
      } else {
        response = await marksService.getAll();
        setMarks(response.data);
        setSummary(calculateSummary(response.data));
        setGpa(null);
      }
    } catch (err) {
      setError('Failed to fetch marks');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchMarks();
    }
  }, [user, fetchMarks]);

  const calculateSummary = (marksList) => {
    if (!marksList || marksList.length === 0) return null;

    const totalSubjects = marksList.length;
    const totalScore = marksList.reduce((sum, mark) => sum + (Number(mark.total_marks) || 0), 0);
    const averageTotal = totalScore / totalSubjects;
    const marksNumbers = marksList.map((mark) => Number(mark.total_marks) || 0);
    const highestTotal = Math.max(...marksNumbers);
    const lowestTotal = Math.min(...marksNumbers);
    const totalCredits = marksList.reduce((sum, mark) => sum + (Number(mark.credits) || 0), 0);
    const averagePoints = marksList.reduce((sum, mark) => sum + (mark.gradeInfo?.points || 0), 0) / totalSubjects;
    const passCount = marksList.filter((mark) => (mark.gradeInfo?.points || 0) > 0).length;
    const failCount = totalSubjects - passCount;
    const passRate = totalSubjects > 0 ? ((passCount / totalSubjects) * 100).toFixed(0) : '0';

    return {
      totalSubjects,
      averageTotal: isFinite(averageTotal) ? averageTotal.toFixed(2) : '0.00',
      highestTotal: isFinite(highestTotal) ? highestTotal : 0,
      lowestTotal: isFinite(lowestTotal) ? lowestTotal : 0,
      totalCredits,
      averagePoints: isFinite(averagePoints) ? averagePoints.toFixed(2) : '0.00',
      passRate,
      passCount,
      failCount,
    };
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (user.role === 'teacher') {
        await marksService.add(formData);
        setFormData({
          student_id: '',
          subject_id: '',
          class_id: '',
          semester: 1,
          internal_marks: '',
          external_marks: '',
        });
        setShowForm(false);
        fetchMarks();
      }
    } catch (err) {
      setError('Failed to add marks');
    }
  };

  if (loading) return <div className="p-8">Loading marks...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Marks & Grades</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {user.role === 'teacher' && (
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg mb-6 hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add Marks'}
        </button>
      )}

      {showForm && user.role === 'teacher' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Add Student Marks</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input
              type="number"
              name="student_id"
              placeholder="Student ID"
              value={formData.student_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="number"
              name="subject_id"
              placeholder="Subject ID"
              value={formData.subject_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="number"
              name="class_id"
              placeholder="Class ID"
              value={formData.class_id}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              required
            />
            <select
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
            <input
              type="number"
              name="internal_marks"
              placeholder="Internal Marks (0-100)"
              value={formData.internal_marks}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              min="0"
              max="100"
              step="0.5"
              required
            />
            <input
              type="number"
              name="external_marks"
              placeholder="External Marks (0-100)"
              value={formData.external_marks}
              onChange={handleChange}
              className="px-4 py-2 border border-gray-300 rounded-lg"
              min="0"
              max="100"
              step="0.5"
              required
            />
            <button
              type="submit"
              className="col-span-2 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
            >
              Add Marks
            </button>
          </form>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Total Subjects</p>
            <p className="text-3xl font-bold mt-2">{summary.totalSubjects}</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Average Total</p>
            <p className="text-3xl font-bold mt-2">{summary.averageTotal}</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Highest Marks</p>
            <p className="text-3xl font-bold mt-2">{summary.highestTotal}</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Lowest Marks</p>
            <p className="text-3xl font-bold mt-2">{summary.lowestTotal}</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Average Grade Points</p>
            <p className="text-3xl font-bold mt-2">{summary.averagePoints}</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Pass Rate</p>
            <p className="text-3xl font-bold mt-2">{summary.passRate}%</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Passed Subjects</p>
            <p className="text-3xl font-bold mt-2">{summary.passCount}</p>
          </div>

          <div className="bg-white p-5 rounded-lg shadow-sm border">
            <p className="text-sm uppercase text-gray-500">Failed Subjects</p>
            <p className="text-3xl font-bold mt-2">{summary.failCount}</p>
          </div>
        </div>
      )}

      {user.role === 'student' && gpa !== null && (
        <div className="mb-8">
          <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white rounded-xl p-6 shadow-lg">
            <p className="text-sm uppercase tracking-widest opacity-90">Cumulative GPA</p>
            <p className="text-5xl font-extrabold mt-3">{gpa}</p>
            <p className="mt-2 text-sm text-white/80">This CGPA is based on your enrolled subjects and weighted score totals.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left font-semibold">Subject</th>
              <th className="px-6 py-3 text-left font-semibold">Semester</th>
              <th className="px-6 py-3 text-left font-semibold">Credits</th>
              <th className="px-6 py-3 text-left font-semibold">Internal</th>
              <th className="px-6 py-3 text-left font-semibold">External</th>
              <th className="px-6 py-3 text-left font-semibold">Total</th>
              <th className="px-6 py-3 text-left font-semibold">Grade</th>
              <th className="px-6 py-3 text-left font-semibold">Points</th>
            </tr>
          </thead>
          <tbody>
            {marks.map((mark) => {
              const totalMarks = mark.total_marks ? Number(mark.total_marks) : 0;
              return (
              <tr key={mark.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{mark.subject_name || mark.subject}</td>
                <td className="px-6 py-3">{mark.semester || 'N/A'}</td>
                <td className="px-6 py-3">{mark.credits || '-'}</td>
                <td className="px-6 py-3">{mark.internal_marks}</td>
                <td className="px-6 py-3">{mark.external_marks}</td>
                <td className="px-6 py-3 font-semibold">{totalMarks > 0 ? totalMarks.toFixed(2) : '-'}</td>
                <td className="px-6 py-3">
                  <span className="px-2 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">
                    {mark.gradeInfo?.grade || '-'}
                  </span>
                </td>
                <td className="px-6 py-3">{mark.gradeInfo?.points || '-'}</td>
              </tr>
            );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Marks;
