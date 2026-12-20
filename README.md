# Merry Christmas 2026

Gunakan Node.js 24 dan jalankan `npm ci`, lalu `npm run dev`.
Ganti penerima, isi, tanda tangan, kalimat cahaya, tiga kenangan (`memories`), dan kalimat penutup (`last`) di `letter.js`. Isi surat akan terlihat di berkas publik situs. Hindari informasi rahasia.

Untuk Vercel, impor repositori sebagai proyek Vite dengan perintah `npm run build` dan direktori keluaran `dist`. Tidak memerlukan variabel lingkungan. Pratinjau lokal hasil build dengan `npm run preview`.

Untuk uji Chromium, jalankan `npx playwright install chromium` sekali. Saat server lokal berjalan pada port 5173, jalankan `npm run smoke`. Gunakan variabel `URL` untuk alamat lain. Hasil tangkapan layar tersimpan di /tmp/xmas*.jpg pada macOS.

Model 3D, lembah, salju, dan hutan dibuat secara prosedural. Latar chalet menggunakan gambar buatan ImageGen di public/chalet.webp. Melodi Silent Night disintesis di browser. Font Great Vibes dan Cormorant Garamond dimuat lokal dari Fontsource.

## Cerita dan cara bermain

Angin memadamkan rumah dan menerbangkan delapan cahayanya. Pemain menjemput cahaya itu dan membawanya pulang.

1. **Terbang.** Arahkan kereta dengan tombol panah atau WASD, atau tahan dan geser layar. Dekati cahaya untuk mengambilnya. Cahaya yang terlewat menunggu di halaman, jadi tidak ada kondisi kalah.
2. **Halaman.** Jalan bebas dengan WASD, tombol panah, atau tombol di layar. Pintu baru bisa dibuka (E atau Buka pintu) setelah semua cahaya terkumpul dan rumah menyala.
3. **Kenangan.** Jalan bebas di dalam rumah dan temukan tiga kenangan di dekat sofa, perapian, dan jendela. Seret layar untuk memutar pandangan. Setelah semuanya ditemukan, dekati pohon lalu pilih Hias pohon (E).
4. **Pohon.** Gantung ketiga kenangan (♥), lalu hiasan lain. Pilih hiasan, ketuk cabang, geser untuk memutar, dan gunakan ↶ untuk membatalkan. Awalnya hanya perapian yang menyala; setiap hiasan menyalakan lampu pohon dan lampu aula sedikit demi sedikit, sampai penuh pada hiasan kedelapan. Hias otomatis tersedia saat belum ada hiasan.
5. **Kado.** Buka kado, ambil surat, lalu ketuk segel amplop. Setelah surat ditutup, dia berjalan ke jendela dan kalimat penutup muncul. Tombol Cahaya menampilkan semua kalimat yang ditemukan.

Lewati langsung menuju tahap menghias. Dengan pengaturan gerak minimal pada perangkat, permainan dimulai dari halaman.

## Struktur

- `main.js`: alur permainan, rumah, dan kado
- `hall.js`: aula, perapian, lantai kayu, karpet, dan pencahayaannya
- `home.js`: jalan bebas di dalam rumah, kamera, dan tiga kenangan
- `tree.js`: pohon Natal dan lampu hiasnya
- `valley.js`: lembah dan kendali terbang
- `yard.js`: salju, lentera, jejak kaki, dan batas jalan
- `lights.js`: cahaya yang dikumpulkan dan penghitungnya
- `nature.js`: noise, tekstur salju, dan pohon cemara
- `actors.js`: gadis, kuda, dan kereta
- `navigation.js`: masukan papan ketik, sentuh, dan penunjuk
- `pilot.mjs`: pemain otomatis untuk uji browser

Aula menggunakan tekstur panorama lokal buatan ImageGen di public/hall.webp. Berkas asli ada di `art/` dan tidak ikut dikirim ke pengunjung; buat ulang versi web dengan `cwebp -q 80 -m 6 -sharp_yuv art/hall.jpg -o public/hall.webp`. Titik pertemuan dinding dan lantai pada foto itu tercatat di `BASE` dalam `hall.js`; sesuaikan bila gambarnya diganti.
