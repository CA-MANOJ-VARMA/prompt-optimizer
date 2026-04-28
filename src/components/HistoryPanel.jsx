import './HistoryPanel.css';

export default function HistoryPanel({ history, onRestore, onClear, onClose }) {
  return (
    <div className="history-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="history-panel">
        <div className="history-header">
          <h2 className="history-title">
            <HistoryIcon /> History
          </h2>
          <div className="history-header-actions">
            {history.length > 0 && (
              <button className="history-clear-btn" onClick={onClear}>
                Clear all
              </button>
            )}
            <button className="history-close" onClick={onClose}>×</button>
          </div>
        </div>

        <div className="history-body">
          {history.length === 0 ? (
            <div className="history-empty">
              <EmptyIcon />
              <p>No sessions yet.</p>
            </div>
          ) : (
            [...history].reverse().map((item) => (
              <HistoryItem key={item.id} item={item} onRestore={onRestore} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function HistoryItem({ item, onRestore }) {
  const timeLabel = formatTimeAgo(item.timestamp);

  return (
    <div className="history-item">
      <div className="history-item-meta">
        <span className="history-item-tag">
          {item.rowCount} {item.rowCount === 1 ? 'case' : 'cases'}
        </span>
        {item.fileName && (
          <span className="history-item-file" title={item.fileName}>
            {truncate(item.fileName, 22)}
          </span>
        )}
        <span className="history-item-time">{timeLabel}</span>
      </div>

      <p className="history-item-preview">{truncate(item.initialPrompt, 140)}</p>

      <div className="history-item-stats">
        {item.usage && (
          <>
            <span className="history-stat">in: {item.usage.input_tokens}</span>
            <span className="history-stat-sep">·</span>
            <span className="history-stat history-stat--teal">
              out: {item.usage.output_tokens}
            </span>
          </>
        )}
        <button className="history-restore-btn" onClick={() => onRestore(item)}>
          Restore →
        </button>
      </div>
    </div>
  );
}

function truncate(str, len) {
  if (!str) return '';
  if (str.length <= len) return str;
  return str.slice(0, len).trimEnd() + '…';
}

function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function HistoryIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-4.66" />
    </svg>
  );
}

function EmptyIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}>
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-4.66" />
    </svg>
  );
}
