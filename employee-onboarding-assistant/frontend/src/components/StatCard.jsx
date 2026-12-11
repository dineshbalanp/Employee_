export default function StatCard({
  label,
  value,
  icon: Icon,
  color = '#2563eb',
  bg = '#eff6ff',
  subtitle,
}) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtitle && (
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4 }}>{subtitle}</div>
        )}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ backgroundColor: bg, color }}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
