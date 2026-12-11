import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const [progressData, setProgressData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient
      .get(`/progress/${id}`)
      .then((res) => setProgressData(res.data.data))
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load employee details.')
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading employee details..." />;

  if (error) {
    return (
      <div>
        <AlertBanner type="error" message={error} />
        <Link to="/employees" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Employees
        </Link>
      </div>
    );
  }

  const emp = progressData.employee;
  const tasks = progressData.tasks || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/employees" className="btn btn-secondary btn-sm" style={{ marginBottom: 10 }}>
            <ArrowLeft size={14} /> Back to Employees
          </Link>
          <h1 className="page-title">{emp.name}</h1>
          <p className="page-subtitle">
            {emp.employeeId} • {emp.designation} ({emp.department})
          </p>
        </div>
        <StatusBadge status={emp.onboardingStatus} />
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h2 className="card-title">Employee Information</h2>
          <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
            <div><strong>Email:</strong> {emp.email}</div>
            <div><strong>Role:</strong> {emp.role}</div>
            <div><strong>Department:</strong> {emp.department}</div>
            <div><strong>Designation:</strong> {emp.designation}</div>
            <div>
              <strong>Joining Date:</strong> {new Date(emp.joiningDate).toLocaleDateString()}
            </div>
            <div>
              <strong>Assigned Manager:</strong>{' '}
              {emp.managerId ? `${emp.managerId.name} (${emp.managerId.email})` : 'Unassigned'}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Onboarding Progress</h2>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#2563eb', marginBottom: 8 }}>
            {progressData.completionPercentage}%
          </div>
          <div className="progress-track" style={{ marginBottom: 14 }}>
            <div
              className="progress-fill"
              style={{ width: `${progressData.completionPercentage}%` }}
            />
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: '0.88rem', color: '#475569' }}>
            <span>Total: <strong>{progressData.totalTasks}</strong></span>
            <span>Completed: <strong>{progressData.completedTasks}</strong></span>
            <span>Pending: <strong>{progressData.pendingTasks}</strong></span>
            <span>Overdue: <strong style={{ color: '#dc2626' }}>{progressData.overdueTasks}</strong></span>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Assigned Checklist Tasks</h2>
        {tasks.length === 0 ? (
          <EmptyState title="No tasks assigned yet" description="Assign checklist tasks from the Checklists page." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Due Date</th>
                  <th>Completed At</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{task.title}</div>
                      {task.description && (
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          {task.description}
                        </div>
                      )}
                    </td>
                    <td>{new Date(task.dueDate).toLocaleDateString()}</td>
                    <td>
                      {task.completedAt
                        ? new Date(task.completedAt).toLocaleDateString()
                        : '—'}
                    </td>
                    <td>
                      <StatusBadge status={task.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
