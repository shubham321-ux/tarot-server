export default function Stars({ value = 0, count }) {
  const full = Math.round(value);
  return (
    <span className="row" style={{ gap: 6 }}>
      <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>
      {count !== undefined && <span className="muted small">({count})</span>}
    </span>
  );
}
