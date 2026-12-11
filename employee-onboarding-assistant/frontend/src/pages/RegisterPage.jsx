import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';

export default function RegisterPage() {
  const [form, setForm] = useState({
    employeeId: '',
    name: '',
    email: '',
    department: '',
    designation: '',
    joiningDate: new Date().toISOString().split('T')[0],
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 540 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div className="sidebar-brand-icon">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Employee Registration</h1>
            <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
              Register your employee onboarding account
            </p>
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="reg-emp-id">Employee ID</label>
              <input
                id="reg-emp-id"
                name="employeeId"
                className="form-input"
                placeholder="EMP101"
                value={form.employeeId}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                name="name"
                className="form-input"
                placeholder="Aarav Sharma"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="form-input"
                placeholder="aarav@company.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-dept">Department</label>
              <input
                id="reg-dept"
                name="department"
                className="form-input"
                placeholder="Engineering"
                value={form.department}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-desig">Designation</label>
              <input
                id="reg-desig"
                name="designation"
                className="form-input"
                placeholder="Software Engineer"
                value={form.designation}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-join">Joining Date</label>
              <input
                id="reg-join"
                name="joiningDate"
                type="date"
                className="form-input"
                value={form.joiningDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-pass">Password (min 6 characters)</label>
            <input
              id="reg-pass"
              name="password"
              type="password"
              className="form-input"
              minLength={6}
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={submitting}
          >
            <UserPlus size={16} />
            <span>{submitting ? 'Creating account...' : 'Register Account'}</span>
          </button>
        </form>

        <p style={{ marginTop: 18, textAlign: 'center', fontSize: '0.86rem', color: '#64748b' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
