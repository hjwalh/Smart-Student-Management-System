import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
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
      <h1 className="text-3xl font-bold mb-8">My Profile</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-6">Personal Information</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-gray-600 font-semibold mb-2">Name</label>
              <p className="text-lg">{profile?.name}</p>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-2">Email</label>
              <p className="text-lg">{profile?.email}</p>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-2">Enrollment Number</label>
              <p className="text-lg">{profile?.enrollment_number}</p>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-2">Date of Birth</label>
              <p className="text-lg">{profile?.date_of_birth || 'Not set'}</p>
            </div>

            <div>
              <label className="block text-gray-600 font-semibold mb-2">Current Semester</label>
              <p className="text-lg">Semester {profile?.semester}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-6">Contact Information</h2>

          {!isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-gray-600 font-semibold mb-2">Phone</label>
                <p className="text-lg">{profile?.phone || 'Not set'}</p>
              </div>

              <div>
                <label className="block text-gray-600 font-semibold mb-2">Address</label>
                <p className="text-lg">{profile?.address || 'Not set'}</p>
              </div>

              <button
                onClick={() => setIsEditing(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 mt-4"
              >
                Edit Profile
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-600 font-semibold mb-2">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <label className="block text-gray-600 font-semibold mb-2">Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                  placeholder="Enter address"
                  rows="4"
                />
              </div>

              <div className="flex space-x-2">
                <button
                  type="submit"
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
                >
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
