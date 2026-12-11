import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import AlertBanner from '../components/AlertBanner';

export default function ProfilePage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await axiosClient.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setSuccess(res.data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Personal onboarding profile and account security</p>
        </div>
        <StatusBadge status={user?.onboardingStatus} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Employee Details</h2>
          <div style={{ display: 'grid', gap: 10, fontSize: '0.92rem' }}>
            <div><strong>Employee ID:</strong> {user?.employeeId}</div>
            <div><strong>Full Name:</strong> {user?.name}</div>
            <div><strong>Email:</strong> {user?.email}</div>
            <div><strong>Role:</strong> {user?.role}</div>
            <div><strong>Department:</strong> {user?.department}</div>
            <div><strong>Designation:</strong> {user?.designation}</div>
            <div>
              <strong>Joining Date:</strong>{' '}
              {user?.joiningDate ? new Date(user.joiningDate).toLocaleDateString() : '—'}
            </div>
            <div>
              <strong>Assigned Manager:</strong>{' '}
              {user?.managerId ? `${user.managerId.name} (${user.managerId.email})` : 'Unassigned'}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Change Password</h2>
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
          <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password (min 6 characters)</label>
              <input
                type="password"
                className="form-input"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <KeyRound size={16} />
              <span>{saving ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
