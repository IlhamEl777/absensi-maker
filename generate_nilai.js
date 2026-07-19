#!/usr/bin/env node
/**
 * generate_nilai.js
 * ---------------------------------------------------------------
 * Program pengisi template "Daftar Nilai" -> menghasilkan file .docx
 * dengan format PERSIS seperti template (header, tabel FORMATIF/SUMATIF,
 * dan blok tanda tangan "Mengetahui" di bawah) diisi dari data JSON.
 *
 * CARA PAKAI:
 *   node generate_nilai.js data.json [output.docx]
 *
 * Jika [output.docx] tidak diisi, nama file otomatis dibuat dari kelas,
 * misal: Daftar_Nilai_Kelas_4A.docx
 *
 * FORMAT data.json (lihat data_nilai_contoh.json):
 * {
 *   "kelas": "4A",
 *   "ta": "2025-2026",             // Tahun Pelajaran (format dgn strip, sesuai template)
 *   "guru": "SRI MINARTI, S.Pd",   // opsional: nama wali kelas -> ditampilkan di
 *                                  // judul, berdampingan dengan "KELAS 4A : ..."
 *                                  // (mis. hasil ekstrak xls_to_json.py). TIDAK
 *                                  // memengaruhi blok tanda tangan di bawah.
 *   "nama": ["SISWA SATU", "SISWA DUA", ...],
 *
 *   // --- opsional, kalau tidak diisi memakai nilai default (sama seperti template asli) ---
 *   "kota": "Bekasi",
 *   "tanggal_ttd": "2026",
 *   "kepala_sekolah": { "nama": "Dedeh Rohidah, M.Pd", "nip": "197106182005012008" },
 *   // Guru mata pelajaran di blok tanda tangan (kanan-bawah); default sama seperti
 *   // template asli (Guru PAI) kecuali di-override manual di sini
 *   "guru_mapel": { "jabatan": "Guru PAI", "nama": "Alfiyah, S.Pd.I", "nip": "197211162025212004" }
 * }
 * ---------------------------------------------------------------
 */

const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, VerticalAlign, ShadingType,
} = require("docx");

// ============================================================
// 1. BACA & VALIDASI INPUT
// ============================================================
const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Pemakaian: node generate_nilai.js data.json [output.docx]");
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

const required = ["kelas", "ta", "nama"];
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
const tanggalTtd = data.tanggal_ttd || "2026";
const kepsek = Object.assign(
  { nama: "Dedeh Rohidah, M.Pd", nip: "197106182005012008", jabatan: `Kepala SDN Tridayasakti 03` },
  data.kepala_sekolah || {}
);
// Guru mapel di blok tanda tangan (kanan-bawah) SELALU memakai nilai default
// template asli, kecuali di-override manual lewat "guru_mapel".
const guru = Object.assign(
  { nama: "Alfiyah, S.Pd.I", nip: "197211162025212004", jabatan: "Guru PAI" },
  data.guru_mapel || {}
);
// Field "guru" (string) = nama wali kelas, ditampilkan di judul KELAS, bukan di
// blok tanda tangan (sama seperti generate_absensi.js).
const waliKelasSuffix = (typeof data.guru === "string" && data.guru.trim())
  ? ` : ${data.guru.trim()}`
  : "";

const students = data.nama;

// ============================================================
// 2. UKURAN KOLOM (DXA) -- sama seperti template asli
// ============================================================
const NO_W = 450;
const NAMA_W = 3600;
const FORMATIF_W = 650; // x5
const JUMLAH_W = 950;
const SUMATIF_W = 650; // x2 (STS, SAS)

const colWidths = [NO_W, NAMA_W, FORMATIF_W, FORMATIF_W, FORMATIF_W, FORMATIF_W, FORMATIF_W, JUMLAH_W, SUMATIF_W, SUMATIF_W];
const TABLE_W = colWidths.reduce((a, b) => a + b, 0);

const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const cellBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

function headerCell(text, opts = {}) {
  const lines = Array.isArray(text) ? text : [text];
  return new TableCell({
    width: { size: opts.width, type: WidthType.DXA },
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    columnSpan: opts.colSpan,
    rowSpan: opts.rowSpan,
    shading: { type: ShadingType.CLEAR, fill: "F2F2F2" },
    margins: { top: 30, bottom: 30, left: 30, right: 30 },
    children: lines.map((line) => new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: line, bold: true, size: 18, font: "Arial" })],
    })),
  });
}

function dataCell(text, width, alignment = AlignmentType.CENTER, bold = false) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    children: [new Paragraph({
      alignment,
      children: [new TextRun({ text: String(text), size: 18, bold, font: "Arial" })],
    })],
  });
}

// ---- Header baris 1 & 2 ----
const headerRow1 = new TableRow({
  tableHeader: true,
  height: { value: 260, rule: "atLeast" },
  children: [
    headerCell("NO", { width: NO_W, rowSpan: 2 }),
    headerCell("NAMA SISWA", { width: NAMA_W, rowSpan: 2 }),
    headerCell("FORMATIF", { width: FORMATIF_W * 5, colSpan: 5 }),
    headerCell("JUMLAH NILAI", { width: JUMLAH_W, rowSpan: 2 }),
    headerCell("SUMATIF", { width: SUMATIF_W * 2, colSpan: 2 }),
  ],
});

const headerRow2 = new TableRow({
  tableHeader: true,
  height: { value: 240, rule: "atLeast" },
  children: [
    headerCell("1", { width: FORMATIF_W }),
    headerCell("2", { width: FORMATIF_W }),
    headerCell("3", { width: FORMATIF_W }),
    headerCell("4", { width: FORMATIF_W }),
    headerCell("5", { width: FORMATIF_W }),
    headerCell("STS", { width: SUMATIF_W }),
    headerCell("SAS", { width: SUMATIF_W }),
  ],
});

// ---- Baris data siswa ----
const dataRows = students.map((name, idx) => {
  const cells = [
    dataCell(idx + 1, NO_W, AlignmentType.CENTER),
    dataCell(name, NAMA_W, AlignmentType.LEFT),
    dataCell("", FORMATIF_W), dataCell("", FORMATIF_W), dataCell("", FORMATIF_W),
    dataCell("", FORMATIF_W), dataCell("", FORMATIF_W),
    dataCell("", JUMLAH_W),
    dataCell("", SUMATIF_W), dataCell("", SUMATIF_W),
  ];
  return new TableRow({ children: cells, height: { value: 240, rule: "atLeast" } });
});

const nilaiTable = new Table({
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
      sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" })], halfW),
      sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" })], TABLE_W - halfW),
    ] }),
    new TableRow({ children: [
      sigCell([
        new Paragraph({ children: [new TextRun({ text: kepsek.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
        new Paragraph({ children: [new TextRun({ text: kepsek.nip ? `NIP. ${kepsek.nip}` : "", size: 20, font: "Times New Roman" })] }),
      ], halfW),
      sigCell([
        new Paragraph({ children: [new TextRun({ text: guru.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
        new Paragraph({ children: [new TextRun({ text: guru.nip ? `NIP. ${guru.nip}` : "", size: 20, font: "Times New Roman" })] }),
      ], TABLE_W - halfW),
    ] }),
  ],
});

// ============================================================
// 4. HEADER JUDUL DOKUMEN
// ============================================================
const doc = new Document({
  sections: [{
    properties: { page: { margin: { top: 250, bottom: 200, left: 500, right: 500 } } },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
        children: [new TextRun({ text: "DAFTAR NILAI", bold: true, size: 28, font: "Times New Roman" })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
        children: [new TextRun({ text: "SDN TRIDAYASAKTI 03", bold: true, size: 28, font: "Times New Roman" })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [new TextRun({ text: `TAHUN PELAJARAN ${data.ta}`, bold: true, size: 28, font: "Times New Roman" })],
      }),
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 120 },
        children: [
          new TextRun({ text: `KELAS ${data.kelas}`, bold: true, size: 26, underline: {}, font: "Times New Roman" }),
          ...(waliKelasSuffix ? [new TextRun({ text: waliKelasSuffix, bold: true, size: 26, font: "Times New Roman" })] : []),
        ],
      }),
      nilaiTable,
      new Paragraph({ text: "", spacing: { before: 60, after: 60 } }),
      sigTable,
    ],
  }],
});

// ============================================================
// 5. SIMPAN FILE
// ============================================================
const outName = process.argv[3] || `Daftar_Nilai_Kelas_${String(data.kelas).replace(/\s+/g, "")}.docx`;
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outName, buf);
  console.log(`Berhasil dibuat: ${outName}`);
});
