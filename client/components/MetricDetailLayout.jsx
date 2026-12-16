export default function MetricDetailLayout({ overview, children }) {
  return (
    <div className="metric-detail-layout">
      <aside className="metric-detail-overview" aria-label="Current conditions">
        {overview}
      </aside>
      <div className="metric-detail-sections">{children}</div>
    </div>
  );
}
