# Merry Christmas 2026

Gunakan Node.js 24 dan jalankan `npm ci`, lalu `npm run dev`.
Ganti penerima, isi, dan tanda tangan di `letter.js`. Isi surat akan terlihat di berkas publik situs. Hindari informasi rahasia.

Untuk Vercel, impor repositori sebagai proyek Vite dengan perintah `npm run build` dan direktori keluaran `dist`. Tidak memerlukan variabel lingkungan. Pratinjau lokal hasil build dengan `npm run preview`.

Untuk uji Chromium, jalankan `npx playwright install chromium` sekali. Saat server lokal berjalan pada port 5173, jalankan `npm run smoke`. Hasil tangkapan layar tersimpan di /tmp/xmas*.jpg pada macOS.

Model 3D dibuat secara prosedural. Latar chalet menggunakan gambar buatan ImageGen di public/chalet.jpg. Melodi Silent Night disintesis di browser. Font Great Vibes dan Cormorant Garamond dimuat lokal dari Fontsource.

## Cara bermain

Setelah perjalanan atau tombol Lewati, pilih hiasan dan ketuk cabang. Geser untuk mengitari pohon. Gunakan tombol ‹ dan ›, A/D, atau panah kiri/kanan untuk berjalan. Batalkan dengan ↶. Selesai menyalakan bintang dan membuka hadiah. Jika belum menaruh hiasan, Hias otomatis akan mengisi pohon. Ulangi menghapus hiasan sesi ini.

Aula menggunakan tekstur panorama lokal buatan ImageGen di public/hall.jpg. Foto chalet diproyeksikan ke permukaan berlapis untuk jalur kamera kedatangan.
