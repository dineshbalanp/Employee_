import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function ProgressPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    axiosClient
      .get('/progress')
      .then((res) => setItems(res.data.data || []))
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load onboarding progress.')
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Calculating onboarding progress..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Progress Tracking</h1>
          <p className="page-subtitle">
            Employee-wise completion percentage, overdue alerts, and onboarding timeline
          </p>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {items.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No progress data available"
            description="Assign onboarding tasks to employees to track their progress."
          />
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {items.map((item) => {
            const isExpanded = expandedId === item.employee._id;
            return (
              <div key={item.employee._id} className="card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{item.employee.name}</h2>
                      <StatusBadge status={item.employee.onboardingStatus} />
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                      {item.employee.employeeId} • {item.employee.department} •{' '}
                      {item.employee.designation}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.86rem' }}>
                      <CheckCircle2 size={15} color="#16a34a" />
                      {item.completedTasks} Completed
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.86rem' }}>
                      <Clock size={15} color="#d97706" />
                      {item.pendingTasks} Pending
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.86rem' }}>
                      <AlertTriangle size={15} color="#dc2626" />
                      {item.overdueTasks} Overdue
                    </span>
                    <strong style={{ fontSize: '1.1rem', color: '#2563eb' }}>
                      {item.completionPercentage}%
                    </strong>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.employee._id)
                      }
                    >
                      {isExpanded ? 'Hide Timeline' : 'View Timeline'}
                    </button>
                  </div>
                </div>

                <div className="progress-track" style={{ marginTop: 12 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${item.completionPercentage}%` }}
                  />
                </div>

                {isExpanded && (
                  <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 10 }}>
                      Onboarding Timeline ({item.tasks.length} tasks)
                    </h3>
                    {item.tasks.length === 0 ? (
                      <p style={{ fontSize: '0.86rem', color: '#64748b' }}>
                        No tasks assigned yet.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {item.tasks.map((task) => {
                          const overdue =
                            task.status !== 'COMPLETED' &&
                            new Date(task.dueDate) < new Date();
                          return (
                            <div
                              key={task._id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '8px 12px',
                                background: '#f8fafc',
                                borderRadius: 8,
                                border: '1px solid #e2e8f0',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                                  {task.title}
                                </div>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                    fontSize: '0.78rem',
                                    color: '#64748b',
                                  }}
                                >
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <Calendar size={12} />
                                    Due: {new Date(task.dueDate).toLocaleDateString()}
                                  </span>
                                  {task.completedAt && (
                                    <span>
                                      Completed: {new Date(task.completedAt).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <StatusBadge status={overdue ? 'OVERDUE' : task.status} />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
