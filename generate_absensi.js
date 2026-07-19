#!/usr/bin/env node
/**
 * generate_absensi.js
 * ---------------------------------------------------------------
 * Program pengisi template "Absensi Siswa" -> menghasilkan file .docx
 * dengan format PERSIS seperti template (header, tabel bulan, dan
 * blok tanda tangan "Mengetahui" di bawah) hanya saja diisi dari data
 * JSON yang diberikan.
 *
 * CARA PAKAI:
 *   node generate_absensi.js data.json [output.docx]
 *
 * Jika [output.docx] tidak diisi, nama file otomatis dibuat dari
 * kelas, misal: Absensi_Siswa_Kelas_2A.docx
 *
 * FORMAT data.json (lihat data_contoh.json):
 * {
 *   "semester": "1",              // "1" -> Juli..Desember, "2" -> Januari..Juni
 *   "ta": "2025/2026",            // Tahun Ajaran
 *   "kelas": "2A",
 *   "nama": ["SISWA SATU", "SISWA DUA", ...],
 *
 *   // --- opsional, kalau tidak diisi memakai nilai default (sama seperti template asli) ---
 *   "kota": "Bekasi",
 *   "tanggal_ttd": "2025",
 *   "kepala_sekolah": { "nama": "DEDE ROHIDAH, M.Pd", "nip": "19610831198305201" },
 *   "guru_mapel": { "jabatan": "Guru Mapel PAI", "nama": "ALFIYAH, S.Pd.I", "nip": "197211162025212004" }
 * }
 * ---------------------------------------------------------------
 */

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, VerticalAlign, ShadingType,
} = require("docx");

// ============================================================
// 1. BACA & VALIDASI INPUT
// ============================================================
const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Pemakaian: node generate_absensi.js data.json [output.docx]");
  process.exit(1);
}
if (!fs.existsSync(inputPath)) {
  console.error(`File tidak ditemukan: ${inputPath}`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(inputPath, "utf8"));
} catch (e) {
  console.error("Gagal membaca JSON:", e.message);
  process.exit(1);
}

const required = ["semester", "ta", "kelas", "nama"];
for (const key of required) {
  if (data[key] === undefined || data[key] === null || data[key] === "") {
    console.error(`Field wajib "${key}" tidak ada / kosong di dalam JSON.`);
    process.exit(1);
  }
}
if (!Array.isArray(data.nama) || data.nama.length === 0) {
  console.error('Field "nama" harus berupa array berisi minimal 1 nama siswa.');
  process.exit(1);
}

// Nilai default persis seperti template asli, dipakai jika tidak diisi di JSON
const kota = data.kota || "Bekasi";
const tanggalTtd = data.tanggal_ttd || "2025";
const kepsek = Object.assign(
  { nama: "DEDE ROHIDAH, M.Pd", nip: "19610831198305201", jabatan: "Kepala Sekolah SDN Tridaya Sakti 03" },
  data.kepala_sekolah || {}
);
const guru = Object.assign(
  { nama: "ALFIYAH, S.Pd.I", nip: "197211162025212004", jabatan: "Guru Mapel PAI" },
  data.guru_mapel || {}
);

const semesterStr = String(data.semester).trim();
const months = semesterStr === "2"
  ? ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI"]
  : ["JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

const students = data.nama;

// ============================================================
// 2. LAYOUT / UKURAN KOLOM (sama seperti template asli)
// ============================================================
const NO_W = 460;
const NAMA_W = 2050;
const DAY_W = 268; // 30 kolom tanggal (6 bulan x 5)
const dayWidths = new Array(30).fill(DAY_W);
const colWidths = [NO_W, NAMA_W, ...dayWidths];
const TABLE_W = colWidths.reduce((a, b) => a + b, 0);

const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const cellBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

function headerCell(text, opts = {}) {
  return new TableCell({
    width: { size: opts.width || NO_W, type: WidthType.DXA },
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    columnSpan: opts.colSpan,
    rowSpan: opts.rowSpan,
    shading: { type: ShadingType.CLEAR, fill: "F2F2F2" },
    margins: { top: 20, bottom: 20, left: 20, right: 20 },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text, bold: true, size: 15, font: "Arial" })],
    })],
  });
}

function dataCell(text, width, alignment = AlignmentType.CENTER, bold = false) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 15, bottom: 15, left: 20, right: 20 },
    children: [new Paragraph({
      alignment,
      children: [new TextRun({ text: String(text), size: 15, bold, font: "Arial" })],
    })],
  });
}

// ---- Header baris 1: NO, NAMA (rowSpan 2) + nama bulan (colSpan 5) ----
const headerRow1Children = [
  headerCell("NO", { width: NO_W, rowSpan: 2 }),
  headerCell("NAMA", { width: NAMA_W, rowSpan: 2 }),
];
months.forEach((m) => headerRow1Children.push(headerCell(m, { width: DAY_W * 5, colSpan: 5 })));
const headerRow1 = new TableRow({ children: headerRow1Children, tableHeader: true, height: { value: 260, rule: "atLeast" } });

// ---- Header baris 2: hanya tanggal 1-5 (NO & NAMA sudah dipakai rowSpan) ----
const headerRow2Children = [];
months.forEach(() => {
  for (let d = 1; d <= 5; d++) headerRow2Children.push(headerCell(String(d), { width: DAY_W }));
});
const headerRow2 = new TableRow({ children: headerRow2Children, tableHeader: true, height: { value: 220, rule: "atLeast" } });

// ---- Baris data siswa ----
const dataRows = students.map((name, idx) => {
  const cells = [
    dataCell(idx + 1, NO_W, AlignmentType.CENTER),
    dataCell(name, NAMA_W, AlignmentType.LEFT),
  ];
  for (let i = 0; i < 30; i++) cells.push(dataCell("", DAY_W));
  return new TableRow({ children: cells, height: { value: 260, rule: "atLeast" } });
});

const attendanceTable = new Table({
  width: { size: TABLE_W, type: WidthType.DXA },
  columnWidths: colWidths,
  rows: [headerRow1, headerRow2, ...dataRows],
});

// ============================================================
// 3. BLOK TANDA TANGAN (format tetap sama seperti template asli)
// ============================================================
function sigCell(children, width) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
    children,
  });
}

const halfW = Math.round(TABLE_W / 2);
const sigTable = new Table({
  width: { size: TABLE_W, type: WidthType.DXA },
  columnWidths: [halfW, TABLE_W - halfW],
  rows: [
    new TableRow({ children: [
      sigCell([new Paragraph({ children: [new TextRun({ text: "Mengetahui", size: 20, font: "Times New Roman" })] })], halfW),
      sigCell([new Paragraph({ children: [new TextRun({ text: `${kota},                              ${tanggalTtd}`, size: 20, font: "Times New Roman" })] })], TABLE_W - halfW),
    ] }),
    new TableRow({ children: [
      sigCell([new Paragraph({ children: [new TextRun({ text: kepsek.jabatan, size: 20, font: "Times New Roman" })] })], halfW),
      sigCell([new Paragraph({ children: [new TextRun({ text: guru.jabatan, size: 20, font: "Times New Roman" })] })], TABLE_W - halfW),
    ] }),
    new TableRow({ children: [
      sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" }), new Paragraph({ text: "" })], halfW),
      sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" }), new Paragraph({ text: "" })], TABLE_W - halfW),
    ] }),
    new TableRow({ children: [
      sigCell([
        new Paragraph({ children: [new TextRun({ text: kepsek.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
        new Paragraph({ children: [new TextRun({ text: `NIP. ${kepsek.nip}`, size: 20, font: "Times New Roman" })] }),
      ], halfW),
      sigCell([
        new Paragraph({ children: [new TextRun({ text: guru.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
        new Paragraph({ children: [new TextRun({ text: `NIP. ${guru.nip}`, size: 20, font: "Times New Roman" })] }),
      ], TABLE_W - halfW),
    ] }),
  ],
});

// ============================================================
// 4. HEADER JUDUL DOKUMEN
// ============================================================
const doc = new Document({
  sections: [{
    properties: { page: { margin: { top: 500, bottom: 500, left: 450, right: 450 } } },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
        children: [new TextRun({ text: `ABSENSI SISWA SEMESTER ${semesterStr}`, bold: true, size: 28, font: "Times New Roman" })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [new TextRun({ text: `TA. ${data.ta}`, bold: true, size: 28, font: "Times New Roman" })],
      }),
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 120 },
        children: [new TextRun({ text: `KELAS ${data.kelas}`, bold: true, size: 26, underline: {}, font: "Times New Roman" })],
      }),
      attendanceTable,
      new Paragraph({ text: "", spacing: { before: 200, after: 200 } }),
      sigTable,
    ],
  }],
});

// ============================================================
// 5. SIMPAN FILE
// ============================================================
const outName = process.argv[3] || `Absensi_Siswa_Kelas_${String(data.kelas).replace(/\s+/g, "")}.docx`;
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outName, buf);
  console.log(`Berhasil dibuat: ${outName}`);
});
