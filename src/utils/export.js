function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportPromptAsTxt(prompt, filename = 'improved-prompt.txt') {
  downloadBlob(new Blob([prompt], { type: 'text/plain' }), filename);
}

export function exportSessionAsJson(session, filename = 'session.json') {
  const data = JSON.stringify(session, null, 2);
  downloadBlob(new Blob([data], { type: 'application/json' }), filename);
}

export function exportResultsAsCsv(rows, columns, columnMapping, testCaseAnalysis, filename = 'test-results.csv') {
  const activeCols = columns.filter(c => columnMapping[c] && columnMapping[c] !== 'ignore');

  const analysisMap = {};
  (testCaseAnalysis || []).forEach(r => { analysisMap[r.row] = r; });

  const escCell = (v) => `"${String(v || '').replace(/"/g, '""')}"`;

  const header = ['#', ...activeCols.map(escCell), 'status', 'reason'].join(',');
  const bodyRows = rows.map((row, i) => {
    const rowNum  = i + 1;
    const analysis = analysisMap[rowNum] || {};
    return [rowNum, ...activeCols.map(c => escCell(row[c])), escCell(analysis.status || ''), escCell(analysis.reason || '')].join(',');
  });

  downloadBlob(new Blob([[header, ...bodyRows].join('\n')], { type: 'text/csv' }), filename);
}
