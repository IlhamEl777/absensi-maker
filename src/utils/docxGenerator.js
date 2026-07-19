import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, VerticalAlign, ShadingType,
} from "docx";

export const generateDocxBlob = async (data) => {
  const dataArray = Array.isArray(data) ? data : [data];

  const createSection = (classData) => {
    // 1. BACA & VALIDASI INPUT (Sekarang menerima object JS)
    const required = ["semester", "ta", "kelas", "nama"];
    for (const key of required) {
      if (classData[key] === undefined || classData[key] === null || classData[key] === "") {
        throw new Error(`Field wajib "${key}" tidak ada / kosong.`);
      }
    }
    if (!Array.isArray(classData.nama) || classData.nama.length === 0) {
      throw new Error('Field "nama" harus berupa array berisi minimal 1 nama siswa.');
    }

    // Nilai default
    const kota = classData.kota || "Bekasi";
    const tanggalTtd = classData.tanggal_ttd || new Date().getFullYear().toString();
    const kepsek = Object.assign(
      { nama: "DEDE ROHIDAH, M.Pd", nip: "19610831198305201", jabatan: "Kepala Sekolah SDN Tridaya Sakti 03" },
      classData.kepala_sekolah || {}
    );
    const guru = Object.assign(
      { nama: "ALFIYAH, S.Pd.I", nip: "197211162025212004", jabatan: "Guru Mapel PAI" },
      classData.guru_mapel || {}
    );

    const semesterStr = String(classData.semester).trim();
    const months = semesterStr === "2"
      ? ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI"]
      : ["JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

    const students = classData.nama;

    // 2. LAYOUT / UKURAN KOLOM
    const NO_W = 460;
    const NAMA_W = 2050;
    const DAY_W = 268;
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

    function dataCell(text, width, alignment = AlignmentType.CENTER, bold = false, fontSize = 15) {
      return new TableCell({
        width: { size: width, type: WidthType.DXA },
        borders: cellBorders,
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 10, bottom: 10, left: 20, right: 20 },
        children: [new Paragraph({
          alignment,
          children: [new TextRun({ text: String(text), size: fontSize, bold, font: "Arial" })],
        })],
      });
    }

    // Header baris 1
    const headerRow1Children = [
      headerCell("NO", { width: NO_W, rowSpan: 2 }),
      headerCell("NAMA", { width: NAMA_W, rowSpan: 2 }),
    ];
    months.forEach((m) => headerRow1Children.push(headerCell(m, { width: DAY_W * 5, colSpan: 5 })));
    const headerRow1 = new TableRow({ children: headerRow1Children, tableHeader: true, height: { value: 260, rule: "atLeast" } });

    // Header baris 2
    const headerRow2Children = [];
    months.forEach(() => {
      for (let d = 1; d <= 5; d++) headerRow2Children.push(headerCell(String(d), { width: DAY_W }));
    });
    const headerRow2 = new TableRow({ children: headerRow2Children, tableHeader: true, height: { value: 220, rule: "atLeast" } });

    // Penyesuaian dinamis jika siswa terlalu banyak (supaya muat 1 lembar)
    const isCrowded = students.length > 34;
    const rowHeight = isCrowded ? 200 : 260;
    const fontSize = isCrowded ? 13 : 15;

    // Baris data siswa
    const dataRows = students.map((name, idx) => {
      const cells = [
        dataCell(idx + 1, NO_W, AlignmentType.CENTER, false, fontSize),
        dataCell(name, NAMA_W, AlignmentType.LEFT, false, fontSize),
      ];
      for (let i = 0; i < 30; i++) cells.push(dataCell("", DAY_W, AlignmentType.CENTER, false, fontSize));
      return new TableRow({ children: cells, height: { value: rowHeight, rule: "atLeast" } });
    });

    const attendanceTable = new Table({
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
          sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" }), new Paragraph({ text: "" })], leftW),
          sigCell([new Paragraph({ text: "" }), new Paragraph({ text: "" }), new Paragraph({ text: "" })], rightW),
        ] }),
        new TableRow({ children: [
          sigCell([
            new Paragraph({ children: [new TextRun({ text: kepsek.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
            new Paragraph({ children: [new TextRun({ text: `NIP. ${kepsek.nip}`, size: 20, font: "Times New Roman" })] }),
          ], leftW),
          sigCell([
            new Paragraph({ children: [new TextRun({ text: guru.nama, size: 20, bold: true, underline: {}, font: "Times New Roman" })] }),
            new Paragraph({ children: [new TextRun({ text: `NIP. ${guru.nip}`, size: 20, font: "Times New Roman" })] }),
          ], rightW),
        ] }),
      ],
    });

    return {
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
          children: [new TextRun({ text: `TA. ${classData.ta}`, bold: true, size: 28, font: "Times New Roman" })],
        }),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { after: 120 },
          children: [new TextRun({ text: `KELAS ${classData.kelas}${classData.guru ? ` : ${classData.guru}` : ""}`, bold: true, size: 26, underline: {}, font: "Times New Roman" })],
        }),
        attendanceTable,
        new Paragraph({ text: "", spacing: { before: 200, after: 200 } }),
        sigTable,
      ],
    };
  };

  const sections = dataArray.map(createSection);

  const doc = new Document({ sections });
  return await Packer.toBlob(doc);
};
