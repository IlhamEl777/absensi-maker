import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, VerticalAlign, ShadingType,
} from "docx";

export const generateNilaiDocxBlob = async (data) => {
  const dataArray = Array.isArray(data) ? data : [data];

  const createSection = (classData) => {
    // 1. BACA & VALIDASI INPUT
    const required = ["ta", "kelas", "nama"];
    for (const key of required) {
      if (classData[key] === undefined || classData[key] === null || classData[key] === "") {
        throw new Error(`Field wajib "${key}" tidak ada / kosong.`);
      }
    }
    if (!Array.isArray(classData.nama) || classData.nama.length === 0) {
      throw new Error('Field "nama" harus berupa array berisi minimal 1 nama siswa.');
    }

    const kota = classData.kota || "Bekasi";
    const tanggalTtd = classData.tanggal_ttd || new Date().getFullYear().toString();
    const kepsek = Object.assign(
      { nama: "Dedeh Rohidah, M.Pd", nip: "197106182005012008", jabatan: `Kepala SDN Tridayasakti 03` },
      classData.kepala_sekolah || {}
    );
    const guru = Object.assign(
      { nama: "Alfiyah, S.Pd.I", nip: "197211162025212004", jabatan: "Guru PAI" },
      classData.guru_mapel || {}
    );

    const waliKelasSuffix = (typeof classData.guru === "string" && classData.guru.trim())
      ? ` : ${classData.guru.trim()}`
      : "";

    const students = classData.nama;

    // 2. UKURAN KOLOM (DXA)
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

    const isCrowded = students.length > 34;
    const rowHeight = isCrowded ? 200 : 240;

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
      return new TableRow({ children: cells, height: { value: rowHeight, rule: "atLeast" } });
    });

    const nilaiTable = new Table({
      width: { size: TABLE_W, type: WidthType.DXA },
      columnWidths: colWidths,
      rows: [headerRow1, headerRow2, ...dataRows],
    });

    // 3. BLOK TANDA TANGAN
    function sigCell(children, width) {
      return new TableCell({
        width: { size: width, type: WidthType.DXA },
        borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
        children,
      });
    }

    const leftW = Math.round(TABLE_W * 0.65);
    const rightW = TABLE_W - leftW;
    const sigTable = new Table({
      width: { size: TABLE_W, type: WidthType.DXA },
      columnWidths: [leftW, rightW],
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: "auto" },
        bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
        left: { style: BorderStyle.NONE, size: 0, color: "auto" },
        right: { style: BorderStyle.NONE, size: 0, color: "auto" },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "auto" },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: "auto" },
      },
      rows: [
        new TableRow({ children: [
          sigCell([new Paragraph({ children: [new TextRun({ text: "Mengetahui", size: 20, font: "Times New Roman" })] })], leftW),
          sigCell([new Paragraph({ children: [new TextRun({ text: `${kota},                              ${tanggalTtd}`, size: 20, font: "Times New Roman" })] })], rightW),
        ] }),
        new TableRow({ children: [
          sigCell([new Paragraph({ children: [new TextRun({ text: kepsek.jabatan, size: 20, font: "Times New Roman" })] })], leftW),
          sigCell([new Paragraph({ children: [new TextRun({ text: guru.jabatan, size: 20, font: "Times New Roman" })] })], rightW),
        ] }),
        new TableRow({ children: [
          sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" })], leftW),
          sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" })], rightW),
        ] }),
        new TableRow({ children: [
          sigCell([
            new Paragraph({ children: [new TextRun({ text: kepsek.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
            new Paragraph({ children: [new TextRun({ text: kepsek.nip ? `NIP. ${kepsek.nip}` : "", size: 20, font: "Times New Roman" })] }),
          ], leftW),
          sigCell([
            new Paragraph({ children: [new TextRun({ text: guru.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
            new Paragraph({ children: [new TextRun({ text: guru.nip ? `NIP. ${guru.nip}` : "", size: 20, font: "Times New Roman" })] }),
          ], rightW),
        ] }),
      ],
    });

    return {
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
          children: [new TextRun({ text: `TAHUN PELAJARAN ${classData.ta}`, bold: true, size: 28, font: "Times New Roman" })],
        }),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { after: 120 },
          children: [
            new TextRun({ text: `KELAS ${classData.kelas}`, bold: true, size: 26, underline: {}, font: "Times New Roman" }),
            ...(waliKelasSuffix ? [new TextRun({ text: waliKelasSuffix, bold: true, size: 26, font: "Times New Roman" })] : []),
          ],
        }),
        nilaiTable,
        new Paragraph({ text: "", spacing: { before: 60, after: 60 } }),
        sigTable,
      ],
    };
  };

  const sections = dataArray.map(createSection);
  const doc = new Document({ sections });
  return await Packer.toBlob(doc);
};
