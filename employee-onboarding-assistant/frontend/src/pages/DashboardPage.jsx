import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ListTodo,
  TrendingUp,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient
      .get('/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load dashboard data.')
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading dashboard statistics..." />;

  const summary = data?.summary || {};
  const recentEmployees = data?.recentEmployees || [];
  const pendingTaskList = data?.pendingTaskList || [];
  const departmentStats = data?.departmentStats || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user?.role === 'EMPLOYEE' ? 'My Onboarding Dashboard' : 'Onboarding Dashboard'}
          </h1>
          <p className="page-subtitle">
            Live onboarding metrics computed directly from MongoDB records
          </p>
        </div>
        <Link to="/assistant" className="btn btn-primary">
          Ask AI Assistant
        </Link>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="stats-grid">
        {user?.role !== 'EMPLOYEE' && (
          <StatCard
            label="Total Employees"
            value={summary.totalEmployees ?? 0}
            icon={Users}
            color="#2563eb"
            bg="#eff6ff"
          />
        )}
        <StatCard
          label="Currently Onboarding"
          value={summary.employeesOnboarding ?? 0}
          icon={Clock}
          color="#0284c7"
          bg="#e0f2fe"
        />
        <StatCard
          label="Completed Onboardings"
          value={summary.completedOnboardings ?? 0}
          icon={CheckCircle2}
          color="#16a34a"
          bg="#dcfce7"
        />
        <StatCard
          label="Pending Tasks"
          value={summary.pendingTasks ?? 0}
          icon={ListTodo}
          color="#d97706"
          bg="#fef3c7"
        />
        <StatCard
          label="Overdue Tasks"
          value={summary.overdueTasks ?? 0}
          icon={AlertTriangle}
          color="#dc2626"
          bg="#fee2e2"
        />
        <StatCard
          label="Overall Progress"
          value={`${summary.overallProgressPercentage ?? 0}%`}
          icon={TrendingUp}
          color="#7c3aed"
          bg="#f3e8ff"
          subtitle={`${summary.completedTasks ?? 0} of ${summary.totalTasks ?? 0} tasks done`}
        />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontWeight: 600 }}>Overall Onboarding Completion</span>
          <span style={{ fontWeight: 700, color: '#2563eb' }}>
            {summary.overallProgressPercentage ?? 0}%
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${summary.overallProgressPercentage ?? 0}%` }}
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">
            {user?.role === 'EMPLOYEE' ? 'My Profile Summary' : 'Recently Added Employees'}
          </h2>
          {recentEmployees.length === 0 ? (
            <EmptyState
              title="No employees found"
              description="Added employees will appear here."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEmployees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{emp.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {emp.employeeId} • {emp.designation}
                        </div>
                      </td>
                      <td>{emp.department}</td>
                      <td>
                        <StatusBadge status={emp.onboardingStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Pending & Overdue Tasks</h2>
          {pendingTaskList.length === 0 ? (
            <EmptyState
              title="No pending tasks"
              description="All assigned onboarding tasks are complete."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Employee</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingTaskList.map((task) => (
                    <tr key={task._id}>
                      <td style={{ fontWeight: 500 }}>{task.title}</td>
                      <td>{task.employee?.name || '—'}</td>
                      <td>{new Date(task.dueDate).toLocaleDateString()}</td>
                      <td>
                        <StatusBadge status={task.isOverdue ? 'OVERDUE' : task.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {departmentStats.length > 0 && user?.role !== 'EMPLOYEE' && (
        <div className="card" style={{ marginTop: 20 }}>
          <h2 className="card-title">Department Onboarding Breakdown</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {departmentStats.map((dept) => {
              const pct = dept.total === 0 ? 0 : Math.round((dept.completed / dept.total) * 100);
              return (
                <div key={dept.department}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.88rem',
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{dept.department}</span>
                    <span style={{ color: '#64748b' }}>
                      {dept.completed}/{dept.total} completed ({dept.inProgress} in progress)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
