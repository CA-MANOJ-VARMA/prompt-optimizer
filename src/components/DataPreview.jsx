import { useState } from 'react';
import { estimateTokens } from '../utils/tokens.js';
import './DataPreview.css';

const PREVIEW_LIMIT = 5;

const ROLE_CLASS = {
  input:   'col-head--input',
  output:  'col-head--output',
  remarks: 'col-head--remarks',
};

export default function DataPreview({ rows, columns, mapping }) {
  const [expanded, setExpanded] = useState(false);
  const [expandedRow, setExpandedRow] = useState(null);

  if (!rows || rows.length === 0) return null;

  // Only show non-ignored columns, in role order: input → output → remarks
  const roleOrder = ['input', 'output', 'remarks'];
  const activeCols = [
    ...roleOrder.flatMap((role) => columns.filter((c) => mapping[c] === role)),
  ];

  if (activeCols.length === 0) return null;

  const visibleRows = expanded ? rows : rows.slice(0, PREVIEW_LIMIT);
  const hasMore = rows.length > PREVIEW_LIMIT;

  return (
    <div className="preview-wrap">
      <div className="preview-header">
        <span className="preview-label">Data Preview</span>
        <span className="preview-count">{rows.length} rows · {activeCols.length} columns</span>
      </div>

      <div className="preview-table-wrap">
        <table className="preview-table">
          <thead>
            <tr>
              <th className="col-num">#</th>
              {activeCols.map((col) => (
                <th key={col} className={ROLE_CLASS[mapping[col]] || ''}>
                  <span className="col-head-name">{col}</span>
                  {mapping[col] && mapping[col] !== 'ignore' && (
                    <span className={`col-head-role role-${mapping[col]}`}>
                      {mapping[col]}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => {
              const isOpen = expandedRow === i;
              const rowText = activeCols.map(c => row[c] || '').join(' ');
              const rowTokens = estimateTokens(rowText);
              return (
                <tr
                  key={i}
                  className={isOpen ? 'row-expanded' : ''}
                  onClick={() => setExpandedRow(isOpen ? null : i)}
                >
                  <td className="col-num">
                    {i + 1}
                    <span className="col-tok" title={`~${rowTokens} tokens`}>~{rowTokens}</span>
                  </td>
                  {activeCols.map((col) => (
                    <td key={col}>
                      <div className={`cell-text cell-${mapping[col]}${isOpen ? ' cell-text--open' : ''}`}>
                        {row[col] || <span className="cell-empty">—</span>}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {hasMore && (
        <button className="preview-toggle" onClick={() => setExpanded((v) => !v)}>
          {expanded ? `▲ Show less` : `▼ Show all ${rows.length} rows`}
        </button>
      )}
    </div>
  );
}
