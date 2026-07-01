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
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">Marks & Grades</h1>
          <p className="page-description">Track academic progress and update student scores with clarity.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      {user.role === 'teacher' && (
        <button onClick={() => setShowForm(!showForm)} className="button-primary mb-6">
          {showForm ? 'Cancel' : 'Add Marks'}
        </button>
      )}

      {showForm && user.role === 'teacher' && (
        <div className="form-panel mb-8">
          <h2 className="text-2xl font-semibold mb-4">Add Student Marks</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="form-field">
              <label htmlFor="student_id">Student ID</label>
              <input
                id="student_id"
                type="number"
                name="student_id"
                placeholder="Student ID"
                value={formData.student_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="subject_id">Subject ID</label>
              <input
                id="subject_id"
                type="number"
                name="subject_id"
                placeholder="Subject ID"
                value={formData.subject_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="class_id">Class ID</label>
              <input
                id="class_id"
                type="number"
                name="class_id"
                placeholder="Class ID"
                value={formData.class_id}
                onChange={handleChange}
                className="input-base"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="semester">Semester</label>
              <select
                id="semester"
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="select-base"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="internal_marks">Internal Marks</label>
              <input
                id="internal_marks"
                type="number"
                name="internal_marks"
                placeholder="Internal Marks (0-100)"
                value={formData.internal_marks}
                onChange={handleChange}
                className="input-base"
                min="0"
                max="100"
                step="0.5"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="external_marks">External Marks</label>
              <input
                id="external_marks"
                type="number"
                name="external_marks"
                placeholder="External Marks (0-100)"
                value={formData.external_marks}
                onChange={handleChange}
                className="input-base"
                min="0"
                max="100"
                step="0.5"
                required
              />
            </div>
            <button type="submit" className="button-primary lg:col-span-2">
              Add Marks
            </button>
          </form>
        </div>
      )}

      {summary && (
        <div className="card-grid mb-8">
          <div className="card-summary">
            <h3>Total Subjects</h3>
            <p>{summary.totalSubjects}</p>
          </div>
          <div className="card-summary">
            <h3>Average Total</h3>
            <p>{summary.averageTotal}</p>
          </div>
          <div className="card-summary">
            <h3>Highest Marks</h3>
            <p>{summary.highestTotal}</p>
          </div>
          <div className="card-summary">
            <h3>Lowest Marks</h3>
            <p>{summary.lowestTotal}</p>
          </div>
        </div>
      )}

      {user.role === 'teacher' && summary && (
        <div className="card-grid mb-8">
          <div className="card-summary">
            <h3>Average Grade Points</h3>
            <p>{summary.averagePoints}</p>
          </div>
          <div className="card-summary">
            <h3>Pass Rate</h3>
            <p>{summary.passRate}%</p>
          </div>
          <div className="card-summary">
            <h3>Passed Subjects</h3>
            <p>{summary.passCount}</p>
          </div>
          <div className="card-summary">
            <h3>Failed Subjects</h3>
            <p>{summary.failCount}</p>
          </div>
        </div>
      )}

      {user.role === 'student' && gpa !== null && (
        <div className="card-panel mb-8">
          <h2 className="text-2xl font-semibold mb-3">Cumulative GPA</h2>
          <p className="text-5xl font-extrabold text-graphite">{gpa}</p>
          <p className="mt-3 text-text-muted max-w-2xl">
            This CGPA is based on your enrolled subjects and weighted score totals.
          </p>
        </div>
      )}

      <div className="table-panel">
        <div className="overflow-x-auto">
          <table className="table-card">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Semester</th>
                <th>Credits</th>
                <th>Internal</th>
                <th>External</th>
                <th>Total</th>
                <th>Grade</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {marks.map((mark) => {
                const totalMarks = mark.total_marks ? Number(mark.total_marks) : 0;
                return (
                  <tr key={mark.id}>
                    <td>{mark.subject_name || mark.subject}</td>
                    <td>{mark.semester || 'N/A'}</td>
                    <td>{mark.credits || '-'}</td>
                    <td>{mark.internal_marks}</td>
                    <td>{mark.external_marks}</td>
                    <td className="font-semibold">{totalMarks > 0 ? totalMarks.toFixed(2) : '-'}</td>
                    <td>
                      <span className="badge badge-neutral">
                        {mark.gradeInfo?.grade || '-'}
                      </span>
                    </td>
                    <td>{mark.gradeInfo?.points || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Marks;
