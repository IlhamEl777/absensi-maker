import { read, utils } from 'xlsx';

const KELAS_HEADER_RE = /^KELAS\s+(\S+)\s+(\S+)\s*:\s*(.+)$/i;
const TA_RE = /TAHUN\s+PELAJARAN\s+(\d{4}\s*\/\s*\d{4})/i;

function extractTaFromSheet(rows) {
  for (let i = 0; i < Math.min(6, rows.length); i++) {
    const row = rows[i];
    if (!row) continue;
    for (const val of row) {
      if (typeof val === 'string') {
        const m = val.match(TA_RE);
        if (m) {
          return m[1].replace(/\s+/g, '');
        }
      }
    }
  }
  return null;
}

function detectNameColumn(rows, start, end) {
  for (let i = start; i < Math.min(start + 8, end); i++) {
    const row = rows[i];
    if (!row) continue;
    for (let ci = 0; ci < row.length; ci++) {
      const val = row[ci];
      if (typeof val === 'string' && val.toUpperCase().includes('NAMA')) {
        return ci;
      }
    }
  }
  return 2; // Fallback ke kolom 2 (index 2 = kolom C) kalau tidak ketemu tulisan NAMA
}

function isRowNumber(val) {
  if (typeof val === 'number') return true;
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) return true;
  return false;
}

function extractBlocksFromSheet(ws) {
  // Dapatkan baris sebagai array of arrays
  const rows = utils.sheet_to_json(ws, { header: 1, defval: null });
  const taGuess = extractTaFromSheet(rows);

  const headerIdx = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;
    const cell = row[0];
    if (typeof cell === 'string' && KELAS_HEADER_RE.test(cell.trim())) {
      headerIdx.push(i);
    }
  }

  const blocks = [];
  for (let hi = 0; hi < headerIdx.length; hi++) {
    const idx = headerIdx[hi];
    const match = rows[idx][0].trim().match(KELAS_HEADER_RE);
    const kelasAngka = match[1];
    const abjad = match[2];
    const guru = match[3].trim();
    
    const end = (hi + 1 < headerIdx.length) ? headerIdx[hi + 1] : rows.length;
    
    const nameCol = detectNameColumn(rows, idx + 1, end);
    const students = [];

    for (let r = idx + 1; r < end; r++) {
      const row = rows[r];
      if (!row) continue;
      const no = row[0];
      const nama = row[nameCol];

      // Baris ini dianggap murid jika kolom pertama (no) berisi angka,
      // dan kolom nama berisi teks yang valid (bukan huruf L/P penanda gender)
      if (
        isRowNumber(no) &&
        typeof nama === 'string' &&
        nama.trim().length > 0 &&
        !['L', 'P'].includes(nama.trim().toUpperCase())
      ) {
        students.push(nama.trim());
      }
    }

    if (students.length > 0) {
      blocks.push({
        kelas: `${kelasAngka}${abjad}`,
        guru: guru,
        nama: students,
        ta_guess: taGuess
      });
    }
  }
  
  return blocks;
}

/**
 * Memparsing ArrayBuffer dari file Excel (xls/xlsx) dan menghasilkan list data absensi.
 * @param {ArrayBuffer} arrayBuffer - Buffer dari file excel yang diunggah
 * @returns {Array<Object>} List data kelas yang siap digunakan
 */
export async function parseExcel(arrayBuffer) {
  const wb = read(arrayBuffer, { type: 'array' });
  const allClasses = [];

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const blocks = extractBlocksFromSheet(ws);
    
    for (const b of blocks) {
      allClasses.push({
        semester: "1", // Default semester
        ta: b.ta_guess || "",
        kelas: b.kelas,
        guru: b.guru,
        nama: b.nama
      });
    }
  }

  return allClasses;
}
