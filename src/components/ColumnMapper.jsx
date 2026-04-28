import './ColumnMapper.css';

const ROLES = [
  { id: 'input',   label: 'Input',   color: 'accent' },
  { id: 'output',  label: 'Output',  color: 'teal'   },
  { id: 'remarks', label: 'Remarks', color: 'yellow' },
  { id: 'ignore',  label: 'Ignore',  color: 'muted'  },
];

export default function ColumnMapper({ columns, mapping, onChange }) {
  if (!columns || columns.length === 0) return null;

  function setRole(col, role) {
    onChange({ ...mapping, [col]: role });
  }

  const activeCols = columns.filter((c) => mapping[c] !== 'ignore');

  return (
    <div className="col-mapper">
      <div className="col-mapper-header">
        <span className="col-mapper-title">Column Roles</span>
        <span className="col-mapper-subtitle">
          {activeCols.length} of {columns.length} columns active
        </span>
      </div>

      <div className="col-mapper-rows">
        {columns.map((col) => {
          const activeRole = mapping[col] || 'ignore';
          return (
            <div key={col} className={`col-mapper-row role-${activeRole}`}>
              <span className="col-name" title={col}>{col}</span>
              <div className="col-role-btns">
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    className={`col-role-btn col-role-btn--${role.color}${activeRole === role.id ? ' active' : ''}`}
                    onClick={() => setRole(col, role.id)}
                  >
                    {role.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <RoleSummary columns={columns} mapping={mapping} />
    </div>
  );
}

function RoleSummary({ columns, mapping }) {
  const byRole = { input: [], output: [], remarks: [] };
  columns.forEach((col) => {
    const r = mapping[col];
    if (byRole[r]) byRole[r].push(col);
  });

  const hasInput   = byRole.input.length > 0;
  const hasOutput  = byRole.output.length > 0;

  return (
    <div className="col-summary">
      {byRole.input.length > 0 && (
        <span className="col-summary-tag col-summary-tag--input">
          Input: {byRole.input.join(', ')}
        </span>
      )}
      {byRole.output.length > 0 && (
        <span className="col-summary-tag col-summary-tag--output">
          Output: {byRole.output.join(', ')}
        </span>
      )}
      {byRole.remarks.length > 0 && (
        <span className="col-summary-tag col-summary-tag--remarks">
          Remarks: {byRole.remarks.join(', ')}
        </span>
      )}
      {!hasInput && (
        <span className="col-summary-warn">⚠ Mark at least one column as Input</span>
      )}
      {!hasOutput && (
        <span className="col-summary-warn">⚠ Mark at least one column as Output</span>
      )}
    </div>
  );
}
