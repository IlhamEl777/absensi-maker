import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generatePdfBlob = async (data) => {
  // 1. BACA & VALIDASI INPUT
  const required = ["semester", "ta", "kelas", "nama"];
  for (const key of required) {
    if (data[key] === undefined || data[key] === null || data[key] === "") {
      throw new Error(`Field wajib "${key}" tidak ada / kosong.`);
    }
  }
  
  const kota = data.kota || "Bekasi";
  const tanggalTtd = data.tanggal_ttd || new Date().getFullYear().toString();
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

  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 10;
  
  // 2. HEADER JUDUL DOKUMEN
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text(`ABSENSI SISWA SEMESTER ${semesterStr}`, pageWidth / 2, 15, { align: "center" });
  doc.text(`TA. ${data.ta}`, pageWidth / 2, 22, { align: "center" });
  
  doc.setFontSize(12);
  doc.text(`KELAS ${data.kelas}${data.guru ? ` : ${data.guru}` : ""}`, margin, 32);

  // 3. MENYUSUN TABEL
  const head = [
    [
      { content: 'NO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NAMA', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      ...months.map(m => ({ content: m, colSpan: 5, styles: { halign: 'center' } }))
    ],
    [
      ...Array(30).fill(0).map((_, i) => ({ content: (i % 5) + 1, styles: { halign: 'center' } }))
    ]
  ];

  const body = data.nama.map((name, idx) => {
    return [
      { content: idx + 1, styles: { halign: 'center' } },
      name,
      ...Array(30).fill('')
    ];
  });

  doc.autoTable({
    startY: 36,
    head: head,
    body: body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      lineWidth: 0.1,
      lineColor: [0, 0, 0],
      textColor: [0, 0, 0],
      cellPadding: 1.5
    },
    headStyles: {
      fillColor: [242, 242, 242],
      textColor: [0, 0, 0],
      fontStyle: 'bold'
    },
    columnStyles: {
      0: { cellWidth: 10 }, // NO
      1: { cellWidth: 50 }, // NAMA
      // Days are distributed automatically
    },
    margin: { left: margin, right: margin, bottom: margin },
    // Force fit onto one page by reducing row height if necessary, though autoTable will break if too large
    // A4 landscape is 210mm high. Margins 10+10 = 20mm. Table start = 36. Available height = 154mm.
  });

  // 4. BLOK TANDA TANGAN
  const finalY = doc.lastAutoTable.finalY || 36;
  
  // Periksa apakah butuh halaman baru untuk tanda tangan (jika sisa ruang kurang dari 35mm)
  if (finalY > doc.internal.pageSize.getHeight() - 40) {
    doc.addPage();
    doc.setPage(doc.internal.getNumberOfPages());
  }
  
  const currentY = (finalY > doc.internal.pageSize.getHeight() - 40) ? 20 : finalY + 10;
  
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  
  const leftX = margin + 20; // geser sedikit ke kanan dari margin kiri
  const rightX = pageWidth - margin - 70; // geser dari margin kanan
  
  doc.text("Mengetahui", leftX, currentY);
  doc.text(`${kota},               ${tanggalTtd}`, rightX, currentY);
  
  doc.text(kepsek.jabatan, leftX, currentY + 5);
  doc.text(guru.jabatan, rightX, currentY + 5);
  
  doc.setFont("times", "bold");
  // Garis bawah dengan font underline tidak didukung langsung sempurna di jsPDF, kita manual draw line atau biarkan tanpa underline
  doc.text(kepsek.nama, leftX, currentY + 25);
  doc.line(leftX, currentY + 26, leftX + doc.getTextWidth(kepsek.nama), currentY + 26);
  doc.text(guru.nama, rightX, currentY + 25);
  doc.line(rightX, currentY + 26, rightX + doc.getTextWidth(guru.nama), currentY + 26);
  
  doc.setFont("times", "normal");
  doc.text(`NIP. ${kepsek.nip}`, leftX, currentY + 30);
  doc.text(`NIP. ${guru.nip}`, rightX, currentY + 30);

  // 5. KELUARKAN SEBAGAI BLOB
  return doc.output('blob');
};
