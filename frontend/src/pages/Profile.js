import React, { useState, useEffect, useCallback } from 'react';
import { studentService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    phone: '',
    address: '',
  });
  const { user } = useAuth();

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const response = await studentService.getById(user.id);
      setProfile(response.data);
      setFormData({
        phone: response.data.phone || '',
        address: response.data.address || '',
      });
    } catch (err) {
      setError('Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user, fetchProfile]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await studentService.update(user.id, formData);
      setIsEditing(false);
      fetchProfile();
    } catch (err) {
      setError('Failed to update profile');
    }
  };

  if (loading) return <div className="p-8">Loading profile...</div>;

  return (
    <div className="p-8">
      <header className="page-header mb-8">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-description">Update your personal details and keep your student profile current.</p>
        </div>
      </header>

      {error && <div className="alert-danger mb-6">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card-panel">
          <h2 className="text-2xl font-semibold mb-6">Personal Information</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-text-secondary font-semibold mb-2">Name</label>
              <p className="text-lg">{profile?.name}</p>
            </div>

            <div>
              <label className="block text-text-secondary font-semibold mb-2">Email</label>
              <p className="text-lg">{profile?.email}</p>
            </div>

            <div>
              <label className="block text-text-secondary font-semibold mb-2">Enrollment Number</label>
              <p className="text-lg">{profile?.enrollment_number}</p>
            </div>

            <div>
              <label className="block text-text-secondary font-semibold mb-2">Date of Birth</label>
              <p className="text-lg">{profile?.date_of_birth || 'Not set'}</p>
            </div>

            <div>
              <label className="block text-text-secondary font-semibold mb-2">Current Semester</label>
              <p className="text-lg">Semester {profile?.semester}</p>
            </div>
          </div>
        </div>

        <div className="card-panel">
          <h2 className="text-2xl font-semibold mb-6">Contact Information</h2>

          {!isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-text-secondary font-semibold mb-2">Phone</label>
                <p className="text-lg">{profile?.phone || 'Not set'}</p>
              </div>

              <div>
                <label className="block text-text-secondary font-semibold mb-2">Address</label>
                <p className="text-lg">{profile?.address || 'Not set'}</p>
              </div>

              <button onClick={() => setIsEditing(true)} className="button-primary mt-4">
                Edit Profile
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-field">
                <label className="block text-text-secondary font-semibold">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="input-base"
                  placeholder="Enter phone number"
                />
              </div>

              <div className="form-field">
                <label className="block text-text-secondary font-semibold">Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="textarea-base"
                  placeholder="Enter address"
                  rows="4"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button type="submit" className="button-primary">
                  Save Changes
                </button>
                <button type="button" onClick={() => setIsEditing(false)} className="button-secondary">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
