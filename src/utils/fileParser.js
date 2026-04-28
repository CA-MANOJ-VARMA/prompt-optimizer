import * as XLSX from 'xlsx';

/**
 * Parse any CSV or Excel file.
 * Returns { rows, columns, warnings }
 *   rows    — array of plain objects keyed by original column names
 *   columns — ordered list of column names (as they appear in the file)
 *   warnings — non-fatal issues
 */
export async function parseFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();

  if (ext === 'csv') return parseCSVFile(file);
  if (ext === 'xls' || ext === 'xlsx') return parseExcelFile(file);

  throw new Error(
    `Unsupported file type: .${ext}. Please upload a .csv, .xls, or .xlsx file.`
  );
}

async function parseCSVFile(file) {
  const text = await file.text();
  return parseSheet(csvToRows(text));
}

async function parseExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return parseSheet(rawRows);
}

function parseSheet(rawRows) {
  if (!rawRows.length) throw new Error('The file appears to be empty.');

  const columns = Object.keys(rawRows[0]).map((k) => k.trim()).filter(Boolean);
  if (!columns.length) throw new Error('No columns found in the file.');

  const warnings = [];
  const rows = rawRows
    .map((raw, i) => {
      const row = {};
      columns.forEach((col) => {
        row[col] = String(raw[col] ?? '').trim();
      });
      if (Object.values(row).every((v) => !v)) return null; // blank row
      return row;
    })
    .filter(Boolean);

  if (!rows.length) throw new Error('No valid data rows found after the header.');

  if (rows.length < 2) {
    warnings.push('Only 1 data row found — more examples will produce better results.');
  }

  return { rows, columns, warnings };
}

// ─── Role auto-detection ───────────────────────────────────────────────────────
// Rule: last column = remarks, second-to-last = output, all others = input.
// Falls back to name matching when there are fewer than 2 columns.

export function detectColumnRoles(columns) {
  const mapping = {};

  if (columns.length >= 2) {
    columns.forEach((col, i) => {
      if (i === columns.length - 1) {
        mapping[col] = 'remarks';
      } else if (i === columns.length - 2) {
        mapping[col] = 'output';
      } else {
        mapping[col] = 'input';
      }
    });
  } else {
    // Fallback for very small files
    columns.forEach((col) => { mapping[col] = 'input'; });
  }

  return mapping;
}

// ─── CSV parser ────────────────────────────────────────────────────────────────

function csvToRows(text) {
  const lines = text.split(/\r?\n/);
  if (!lines.length) return [];

  const first = lines[0];
  const delimiter =
    (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length &&
    (first.match(/\t/g) || []).length > (first.match(/;/g) || []).length
      ? '\t'
      : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length
      ? ';'
      : ',';

  const headers = parseCSVLine(first, delimiter).map((h) => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseCSVLine(line, delimiter);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? '';
    });
    rows.push(row);
  }

  return rows;
}

function parseCSVLine(line, delimiter = ',') {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(current); current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}
