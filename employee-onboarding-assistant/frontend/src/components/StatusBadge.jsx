export default function StatusBadge({ status }) {
  const map = {
    COMPLETED: { label: 'Completed', cls: 'badge-success' },
    IN_PROGRESS: { label: 'In Progress', cls: 'badge-info' },
    PENDING: { label: 'Pending', cls: 'badge-warning' },
    NOT_STARTED: { label: 'Not Started', cls: 'badge-neutral' },
    PROCESSING: { label: 'Processing', cls: 'badge-warning' },
    FAILED: { label: 'Failed', cls: 'badge-danger' },
    OVERDUE: { label: 'Overdue', cls: 'badge-danger' },
  };

  const info = map[status] || { label: status || 'Unknown', cls: 'badge-neutral' };
  return <span className={`badge ${info.cls}`}>{info.label}</span>;
}
