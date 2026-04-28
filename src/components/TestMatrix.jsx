import { useState } from 'react';
import './TestMatrix.css';

const STATUS_LABEL = { PASS: 'Pass', FAIL: 'Fail', PARTIAL: 'Partial' };

function truncate(str, len) {
  if (!str) return '';
  return str.length <= len ? str : str.slice(0, len).trimEnd() + '…';
}

export default function TestMatrix({ testCaseAnalysis, rows, columns, columnMapping, onAddFewShot }) {
  const [filter, setFilter]       = useState('all'); // 'all' | 'PASS' | 'FAIL' | 'PARTIAL'
  const [expandedRow, setExpandedRow] = useState(null);

  if (!testCaseAnalysis || testCaseAnalysis.length === 0) {
    return (
      <div className="tm-empty">
        <p>No test case scoring available.</p>
        <p>Run an analysis to see per-test-case scoring here. If you already ran one, the model may have hit the output token limit — try raising <strong>Max output tokens</strong> in Settings.</p>
      </div>
    );
  }

  const passCount    = testCaseAnalysis.filter(r => r.status === 'PASS').length;
  const failCount    = testCaseAnalysis.filter(r => r.status === 'FAIL').length;
  const partialCount = testCaseAnalysis.filter(r => r.status === 'PARTIAL').length;
  const total        = testCaseAnalysis.length;
  const passRate     = Math.round((passCount / total) * 100);

  const inputCols  = columns.filter(c => columnMapping[c] === 'input');
  const outputCols = columns.filter(c => columnMapping[c] === 'output');

  const displayed = filter === 'all'
    ? testCaseAnalysis
    : testCaseAnalysis.filter(r => r.status === filter);

  // Cluster failures by keyword patterns in reasons
  const failItems    = testCaseAnalysis.filter(r => r.status === 'FAIL' || r.status === 'PARTIAL');
  const passItems    = testCaseAnalysis.filter(r => r.status === 'PASS');

  function handleAddExamples() {
    if (!onAddFewShot) return;
    const examples = passItems.map(r => {
      const row = rows[r.row - 1];
      if (!row) return null;
      const inputParts  = inputCols.map(c => `${c}: ${row[c] || ''}`).join('\n');
      const outputParts = outputCols.map(c => `${c}: ${row[c] || ''}`).join('\n');
      return `<example>\n${inputParts}\n---\n${outputParts}\n</example>`;
    }).filter(Boolean);
    onAddFewShot(examples.join('\n\n'));
  }

  return (
    <div className="test-matrix">

      {/* Summary bar */}
      <div className="tm-summary">
        <div className="tm-summary-stats">
          <button
            className={`tm-stat tm-stat--pass${filter === 'PASS' ? ' active' : ''}`}
            onClick={() => setFilter(f => f === 'PASS' ? 'all' : 'PASS')}
          >
            <span className="tm-stat-num">{passCount}</span>
            <span className="tm-stat-label">Pass</span>
          </button>
          <button
            className={`tm-stat tm-stat--partial${filter === 'PARTIAL' ? ' active' : ''}`}
            onClick={() => setFilter(f => f === 'PARTIAL' ? 'all' : 'PARTIAL')}
          >
            <span className="tm-stat-num">{partialCount}</span>
            <span className="tm-stat-label">Partial</span>
          </button>
          <button
            className={`tm-stat tm-stat--fail${filter === 'FAIL' ? ' active' : ''}`}
            onClick={() => setFilter(f => f === 'FAIL' ? 'all' : 'FAIL')}
          >
            <span className="tm-stat-num">{failCount}</span>
            <span className="tm-stat-label">Fail</span>
          </button>
        </div>

        <div className="tm-progress-wrap">
          <div className="tm-progress-track">
            <div className="tm-progress-bar tm-progress-bar--pass"    style={{ width: `${(passCount    / total) * 100}%` }} />
            <div className="tm-progress-bar tm-progress-bar--partial" style={{ width: `${(partialCount / total) * 100}%` }} />
            <div className="tm-progress-bar tm-progress-bar--fail"    style={{ width: `${(failCount    / total) * 100}%` }} />
          </div>
          <span className="tm-pass-rate">{passRate}% predicted pass</span>
        </div>

        {passItems.length > 0 && onAddFewShot && (
          <button className="tm-fewshot-btn" onClick={handleAddExamples} title="Append passing test cases as few-shot examples to the improved prompt">
            <ExamplesIcon />
            Add {passItems.length} passing {passItems.length === 1 ? 'example' : 'examples'} to prompt
          </button>
        )}
      </div>

      {/* Failure clustering hint */}
      {failItems.length > 0 && filter === 'all' && (
        <div className="tm-cluster-hint">
          <ClusterIcon />
          <span>{failItems.length} test {failItems.length === 1 ? 'case' : 'cases'} not fully addressed — click <strong>Fail</strong> or <strong>Partial</strong> to filter</span>
        </div>
      )}

      {/* Row list */}
      <div className="tm-rows">
        {displayed.length === 0 ? (
          <div className="tm-no-results">No {filter.toLowerCase()} cases.</div>
        ) : (
          displayed.map(({ row, status, reason }) => {
            const rowData = rows[row - 1];
            const isOpen  = expandedRow === row;

            return (
              <div
                key={row}
                className={`tm-row tm-row--${status.toLowerCase()}${isOpen ? ' tm-row--open' : ''}`}
                onClick={() => setExpandedRow(isOpen ? null : row)}
              >
                <div className="tm-row-head">
                  <span className="tm-row-num">#{row}</span>
                  <span className={`tm-badge tm-badge--${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>
                  <span className="tm-reason">{reason}</span>
                  <ChevronIcon open={isOpen} />
                </div>

                {isOpen && rowData && (
                  <div className="tm-row-detail">
                    {inputCols.map(c => (
                      <div key={c} className="tm-detail-field">
                        <span className="tm-detail-label input-label">{c}</span>
                        <span className="tm-detail-val">{rowData[c] || '—'}</span>
                      </div>
                    ))}
                    {outputCols.map(c => (
                      <div key={c} className="tm-detail-field">
                        <span className="tm-detail-label output-label">{c}</span>
                        <span className="tm-detail-val">{rowData[c] || '—'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg className={`tm-chevron${open ? ' tm-chevron--open' : ''}`} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function ExamplesIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="12" y1="18" x2="12" y2="12"/>
      <line x1="9" y1="15" x2="15" y2="15"/>
    </svg>
  );
}

function ClusterIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
  );
}
