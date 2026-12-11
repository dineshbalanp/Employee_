export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div style={{ marginBottom: 10, opacity: 0.65 }}>
          <Icon size={36} />
        </div>
      )}
      <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
        {title}
      </h3>
      {description && <p style={{ fontSize: '0.88rem', marginBottom: 14 }}>{description}</p>}
      {action}
    </div>
  );
}
