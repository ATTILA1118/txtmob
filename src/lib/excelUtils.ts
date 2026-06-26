import * as XLSX from 'xlsx';

export type SheetRow = Record<string, string | number | boolean | null | undefined>;

export function exportToExcel(rows: SheetRow[], filename: string): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Date');
  XLSX.writeFile(wb, filename);
}

export interface ParsedExcel {
  headers: string[];
  rows: SheetRow[];
}

export function parseExcelFile(file: File): Promise<ParsedExcel> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array', cellText: true, cellDates: false });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, { header: 1, defval: '', raw: true });
        if (!raw.length) { resolve({ headers: [], rows: [] }); return; }
        const headers = (raw[0] as (string | number | null)[]).map(h => String(h ?? '').trim());
        const rows: SheetRow[] = [];
        for (let i = 1; i < raw.length; i++) {
          const rowArr = raw[i] as (string | number | boolean | null)[];
          const obj: SheetRow = {};
          headers.forEach((h, idx) => { obj[h] = rowArr[idx] ?? ''; });
          rows.push(obj);
        }
        resolve({ headers, rows });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}
