import { useEffect, useState } from 'react';
import { Plus, Sparkles, Pencil, Trash2, X } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

export default function ChecklistsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isEmployee = user?.role === 'EMPLOYEE';

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    employeeId: '',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'PENDING',
  });

  const loadTasks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedEmployee) params.employeeId = selectedEmployee;
      if (statusFilter) params.status = statusFilter;
      const res = await axiosClient.get('/tasks', { params });
      setTasks(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load checklist tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isEmployee) {
      axiosClient
        .get('/employees')
        .then((res) => setEmployees(res.data.data || []))
        .catch(() => {});
    }
  }, [isEmployee]);

  useEffect(() => {
    loadTasks();
  }, [selectedEmployee, statusFilter]);

  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const pct = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  const openCreateModal = () => {
    setEditingTaskId(null);
    setTaskForm({
      title: '',
      description: '',
      employeeId: selectedEmployee || employees[0]?._id || '',
      dueDate: new Date().toISOString().split('T')[0],
      status: 'PENDING',
    });
    setShowModal(true);
  };

  const openEditModal = (task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      employeeId: task.employeeId?._id || task.employeeId,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      status: task.status,
    });
    setShowModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingTaskId) {
        await axiosClient.put(`/tasks/${editingTaskId}`, taskForm);
        setSuccess('Task updated successfully.');
      } else {
        await axiosClient.post('/tasks', taskForm);
        setSuccess('Task created successfully.');
      }
      setShowModal(false);
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task.');
    }
  };

  const handleAssignDefaultChecklist = async () => {
    if (!selectedEmployee) {
      setError('Please select an employee first to assign the standard checklist.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await axiosClient.post(`/tasks/template/${selectedEmployee}`);
      setSuccess(res.data.message);
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign default checklist.');
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      await axiosClient.put(`/tasks/${taskId}`, { status: nextStatus });
      setSuccess('Task status updated.');
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task status.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this onboarding task?')) return;
    setError('');
    setSuccess('');
    try {
      await axiosClient.delete(`/tasks/${taskId}`);
      setSuccess('Task deleted.');
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Onboarding Checklists</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Create, assign, and track onboarding tasks for employees'
              : 'View assigned onboarding tasks and update your completion progress'}
          </p>
        </div>

        {isAdmin && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleAssignDefaultChecklist}
            >
              <Sparkles size={16} />
              <span>Assign Standard 8 Tasks</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} />
              <span>Add Task</span>
            </button>
          </div>
        )}
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!isEmployee && (
              <select
                className="form-select"
                style={{ width: 240 }}
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                <option value="">All Employees</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.employeeId})
                  </option>
                ))}
              </select>
            )}
            <select
              className="form-select"
              style={{ width: 180 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Task Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div style={{ minWidth: 220 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
              <span>Checklist Completion</span>
              <strong>
                {completedCount}/{tasks.length} ({pct}%)
              </strong>
            </div>
            <div className="progress-track" style={{ marginTop: 4 }}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner message="Loading checklist tasks..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No checklist tasks found"
            description={
              isAdmin
                ? 'Select an employee and click "Assign Standard 8 Tasks" or add a custom task.'
                : 'No onboarding tasks have been assigned to you yet.'
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  {!isEmployee && <th>Employee</th>}
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Completed On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const isOverdue =
                    task.status !== 'COMPLETED' && new Date(task.dueDate) < new Date();
                  return (
                    <tr key={task._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{task.title}</div>
                        {task.description && (
                          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                            {task.description}
                          </div>
                        )}
                      </td>
                      {!isEmployee && <td>{task.employeeId?.name || '—'}</td>}
                      <td>
                        <div>{new Date(task.dueDate).toLocaleDateString()}</div>
                        {isOverdue && (
                          <span style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 600 }}>
                            Overdue
                          </span>
                        )}
                      </td>
                      <td>
                        {isAdmin || isEmployee ? (
                          <select
                            className="form-select"
                            style={{ width: 145, padding: '5px 8px', fontSize: '0.82rem' }}
                            value={task.status}
                            onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                          </select>
                        ) : (
                          <StatusBadge status={task.status} />
                        )}
                      </td>
                      <td>
                        {task.completedAt
                          ? new Date(task.completedAt).toLocaleDateString()
                          : '—'}
                      </td>
                      <td>
                        {isAdmin ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(task)}
                              title="Edit Task"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteTask(task._id)}
                              title="Delete Task"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <StatusBadge status={task.status} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingTaskId ? 'Edit Onboarding Task' : 'Create Onboarding Task'}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTask}>
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input
                  className="form-input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Assign Employee</label>
                  <select
                    className="form-select"
                    value={taskForm.employeeId}
                    onChange={(e) => setTaskForm({ ...taskForm, employeeId: e.target.value })}
                    required
                  >
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.name} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTaskId ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
