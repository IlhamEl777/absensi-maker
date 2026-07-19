import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';

const sampleClassData = {
  kelas: "1A",
  guru: "JOHN DOE, S.Pd",
  semester: 1,
  ta: "2026/2027",
  nama: [
    "ACHMAD FADILLAH",
    "BELLA SAPUTRI",
    "CHANDRA WIJAYA"
  ],
  kota: "Bekasi",
  tanggal_ttd: "2026",
  kepala_sekolah: {
    nama: "DEDE ROHIDAH, M.Pd",
    nip: "19610831198305201",
    jabatan: "Kepala Sekolah SDN Tridaya Sakti 03"
  },
  guru_mapel: {
    nama: "ALFIYAH, S.Pd.I",
    nip: "197211162025212004",
    jabatan: "Guru Mapel PAI"
  }
};

const sampleClassData2 = {
  kelas: "2B",
  guru: "JANE ROE, S.Pd",
  semester: 1,
  ta: "2026/2027",
  nama: [
    "DINA AMELIA",
    "EKO PRASETYO",
    "FAHRI AKBAR"
  ],
  kota: "Bekasi",
  tanggal_ttd: "2026",
  kepala_sekolah: {
    nama: "DEDE ROHIDAH, M.Pd",
    nip: "19610831198305201",
    jabatan: "Kepala Sekolah SDN Tridaya Sakti 03"
  },
  guru_mapel: {
    nama: "ALFIYAH, S.Pd.I",
    nip: "197211162025212004",
    jabatan: "Guru Mapel PAI"
  }
};

export const downloadSampleSingleJson = () => {
  const blob = new Blob([JSON.stringify(sampleClassData, null, 2)], { type: 'application/json' });
  saveAs(blob, 'sample_absensi_single.json');
};

export const downloadSampleBatchJson = () => {
  const batchData = [sampleClassData, sampleClassData2];
  const blob = new Blob([JSON.stringify(batchData, null, 2)], { type: 'application/json' });
  saveAs(blob, 'sample_absensi_batch.json');
};

export const downloadSampleExcel = () => {
  // Creating a worksheet that matches the format expected by excelParser.js
  const wb = XLSX.utils.book_new();
  
  const wsData = [
    ["DAFTAR HADIR SISWA", null, null, "TAHUN PELAJARAN 2026 / 2027"],
    [],
    ["KELAS 1 A : JOHN DOE, S.Pd"],
    ["NO", "NIS", "NAMA SISWA", "L/P"],
    [1, "1001", "ACHMAD FADILLAH", "L"],
    [2, "1002", "BELLA SAPUTRI", "P"],
    [3, "1003", "CHANDRA WIJAYA", "L"],
    [],
    ["KELAS 2 B : JANE ROE, S.Pd"],
    ["NO", "NIS", "NAMA SISWA", "L/P"],
    [1, "2001", "DINA AMELIA", "P"],
    [2, "2002", "EKO PRASETYO", "L"],
    [3, "2003", "FAHRI AKBAR", "L"]
  ];
  
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  
  // Set column widths for better readability
  const wscols = [
    {wch: 5},   // NO
    {wch: 15},  // NIS
    {wch: 30},  // NAMA SISWA
    {wch: 5}    // L/P
  ];
  ws['!cols'] = wscols;
  
  XLSX.utils.book_append_sheet(wb, ws, "Sampel Absensi");
  
  // Generate buffer
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  
  saveAs(data, 'sample_absensi.xlsx');
};
