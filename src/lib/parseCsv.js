// Minimal CSV reader — handles quoted fields, escaped quotes and CRLF line endings.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  row.push(field);
  if (row.some(f => f.trim() !== '')) rows.push(row);

  return rows.filter(r => r.some(f => f.trim() !== ''));
}

// Reads a CSV file into engagement rows: { PNumber, KAPoints, CEHours }
export function parseEngagementCsv(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];

  const normalise = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const header = rows[0].map(normalise);

  const findIndex = (...names) => header.findIndex(h => names.includes(h));
  const pIdx = findIndex('pnumber', 'pno', 'personnelnumber');
  const kaIdx = findIndex('kapoints', 'points', 'keepingactivepoints');
  const ceIdx = findIndex('cehours', 'hours', 'communityengagementhours');

  if (pIdx === -1) return [];

  return rows.slice(1).map(cells => ({
    PNumber: (cells[pIdx] || '').trim(),
    KAPoints: kaIdx === -1 ? 0 : Number((cells[kaIdx] || '0').replace(/[^0-9.-]/g, '')) || 0,
    CEHours: ceIdx === -1 ? 0 : Number((cells[ceIdx] || '0').replace(/[^0-9.-]/g, '')) || 0,
  }));
}