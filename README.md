# Absensi Maker 📝

Aplikasi web sederhana untuk men-generate (membuat otomatis) format dokumen daftar hadir siswa/mahasiswa secara instan. Tidak perlu lagi membuat tabel nama satu-per-satu di Microsoft Word!

## ✨ Fitur

- **Upload Data**: Mendukung file JSON untuk mengunggah daftar nama siswa.
- **Batch Mode**: Bisa mengunggah banyak file JSON sekaligus untuk membuat daftar hadir beberapa kelas secara bersamaan.
- **Preview & Edit**: Melihat pratinjau tampilan dokumen dan mengedit data langsung sebelum dokumen diunduh.
- **Export ke DOCX**: Mendownload hasil daftar hadir dalam format Microsoft Word (.docx) yang bisa diedit lebih lanjut.
- **Sample Data**: Tersedia format sampel JSON yang bisa diunduh sebagai kerangka acuan data.
- **100% Client-Side**: Aplikasi ini berjalan murni di sisi browser pengguna tanpa perlu mengirim data privasi ke server.

## 🛠️ Teknologi yang Digunakan

- [React](https://reactjs.org/) (Vite)
- [Lucide Icons](https://lucide.dev/) untuk ikon modern.
- [JSZip](https://stuk.github.io/jszip/) untuk pembuatan arsip ZIP.
- *Custom Generator* DOCX.

## 🚀 Cara Menjalankan Secara Lokal

1. Pastikan Anda sudah menginstal [Node.js](https://nodejs.org/).
2. Lakukan *clone* (unduh) repositori ini ke komputer Anda.
3. Buka terminal di dalam folder repositori dan jalankan perintah:
   ```bash
   npm install
   ```
4. Setelah instalasi selesai, jalankan server pengembangan:
   ```bash
   npm run dev
   ```
5. Buka `http://localhost:5173` di browser Anda.

## 📦 Panduan Deployment (Vercel / Netlify)

Aplikasi ini dapat di-*hosting* dengan mudah menggunakan layanan cloud gratis:
1. Jalankan perintah `npm run build`.
2. Folder `dist` akan tercipta secara otomatis.
3. Seret (Drag & Drop) folder `dist` tersebut ke layanan seperti **Netlify Drop** (app.netlify.com/drop), atau deploy langsung menggunakan Vercel CLI (`npx vercel`).

## 📝 Format JSON Data

Pastikan struktur JSON yang di-*upload* mengikuti format berikut:
```json
{
  "semester": "Ganjil",
  "ta": "2023/2024",
  "kelas": "X IPA 1",
  "guru": "Nama Guru",
  "nama": [
    "Siswa 1",
    "Siswa 2",
    "Siswa 3"
  ]
}
```

---
Dibuat dengan ❤️ untuk memudahkan administrasi kelas.
