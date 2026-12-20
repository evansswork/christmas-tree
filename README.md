# Merry Christmas 2026

[Mainkan di christmas-tree-k12.vercel.app](https://christmas-tree-k12.vercel.app)

Permainan Natal 3D dengan Three.js, GSAP, dan Vite. Bawa pulang delapan cahaya, temukan tiga kenangan, lalu hias pohon untuk membuka surat.

## Jalankan secara lokal

Gunakan Node.js 24.

```sh
npm ci
npm run dev
```

## Personalisasi

Edit [src/content/letter.js](src/content/letter.js) untuk mengganti penerima, isi surat, tanda tangan, kalimat cahaya, tiga kenangan (`memories`), dan penutup (`last`). Semua teks ini dapat dibaca publik di repositori dan situs.

## Cerita dan cara bermain

Angin memadamkan rumah dan menerbangkan delapan cahayanya. Pemain menjemput cahaya itu dan membawanya pulang.

1. **Terbang.** Arahkan kereta dengan tombol panah atau WASD, atau tahan dan geser layar. Dekati cahaya untuk mengambilnya. Cahaya yang terlewat menunggu di halaman, jadi tidak ada kondisi kalah.
2. **Halaman.** Jalan bebas dengan WASD, tombol panah, atau tombol di layar. Pintu baru bisa dibuka (E atau Buka pintu) setelah semua cahaya terkumpul dan rumah menyala.
3. **Kenangan.** Jalan bebas di dalam rumah dan temukan tiga kenangan di dekat sofa, perapian, dan jendela. Seret layar untuk memutar pandangan. Setelah semuanya ditemukan, dekati pohon lalu pilih Hias pohon (E).
4. **Pohon.** Gantung ketiga kenangan (♥), lalu hiasan lain. Pilih hiasan, ketuk cabang, geser untuk memutar, dan gunakan ↶ untuk membatalkan. Awalnya hanya perapian yang menyala; setiap hiasan menyalakan lampu pohon dan lampu aula sedikit demi sedikit, sampai penuh pada hiasan kedelapan. Hias otomatis tersedia saat belum ada hiasan.
5. **Kado.** Buka kado, ambil surat, lalu ketuk segel amplop. Setelah surat ditutup, dia berjalan ke jendela dan kalimat penutup muncul. Tombol Cahaya menampilkan semua kalimat yang ditemukan.

Lewati langsung menuju tahap menghias. Dengan pengaturan gerak minimal pada perangkat, permainan dimulai dari halaman.

## Struktur proyek

| Lokasi | Isi |
| --- | --- |
| `src/main.js` | Alur permainan, kamera, dan animasi kado |
| `src/content/` | Surat dan teks personal |
| `src/game/` | Kontrol, pengumpulan cahaya, dan pencarian kenangan |
| `src/scenes/` | Lembah, halaman, dan aula |
| `src/models/` | Karakter, kereta, pohon Natal, dan vegetasi |
| `src/styles/` | Tampilan antarmuka |
| `public/images/` | Gambar WebP yang dimuat saat bermain |
| `assets/originals/` | Berkas sumber JPG untuk pengolahan aset |
| `tests/` | Skenario Playwright dan kendali pemain otomatis |

## Pengujian dan deploy

Dengan server pengembangan berjalan, buka terminal kedua.

```sh
npx playwright install chromium
npm test
```

Tes memakai server pengembangan di port 5173 karena membaca `window.game` yang hanya tersedia saat pengembangan. Atur `URL` untuk port lain. Tangkapan layar disimpan di `/tmp/xmas*.jpg`.

Jalankan `npm run build` untuk membuat `dist/` dan `npm run preview` untuk melihat hasilnya. Vercel memakai preset Vite tanpa variabel lingkungan.

## Aset

Latar chalet dan panorama aula dibuat dengan ImageGen. Untuk mengonversi ulang panorama, jalankan `cwebp -q 80 -m 6 -sharp_yuv assets/originals/hall.jpg -o public/images/hall.webp`. Jika mengganti panorama, sesuaikan batas dinding dan lantai di `BASE` dalam [hall.js](src/scenes/hall.js).

Model 3D dibuat secara prosedural. Browser menyintesis melodi Silent Night. Font Great Vibes dan Cormorant Garamond dimuat lokal dari Fontsource.
