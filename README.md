# Membaca Buku Purnama — Ruang Baca

Rak buku dalam bentuk web. 15 buku: filsafat, sastra, Stoikisme, puisi Chairil Anwar, dan tiga karya Tan Malaka. Semua teks berasal dari domain publik (Standard Ebooks dan Wikisumber Indonesia).

## Online

Situs ini bisa dibuka tanpa menyalakan laptop:

```
https://purnamakilat207-beep.github.io/membacabukupurnama/
```

Repositori: `purnamakilat207-beep/membacabukupurnama` (GitHub Pages).

## Menjalankan secara lokal

```bash
cd ~/purnama-web
./start.sh
```

Atau klik ikon **Membaca Buku Purnama** di desktop / menu aplikasi. Alamat lokalnya:

```
http://membacabukupurnama.localhost:8000/
```

Nama `*.localhost` otomatis mengarah ke laptop ini, jadi tidak perlu mengingat angka IP.

Untuk berbagi di Wi-Fi yang sama, buka tombol **Bagikan** di pojok kanan atas. Alamat LAN akan muncul (misalnya `http://192.168.x.x:8000`). Biarkan server menyala selama orang lain membaca.

Buku berbahasa Inggris tetap bisa dibaca dengan bantuan terjemahan browser: klik ikon terjemahan di bilah alamat Brave, atau klik kanan halaman lalu pilih **Terjemahkan ke bahasa Indonesia**.

## Yang bisa dilakukan

- Pintu masuk dengan nama pembaca; nama tersimpan di perangkat, bukan akun.
- Rak dengan 15 slot buku, pencarian, dan filter bahasa/status.
- Progres bacaan tersimpan otomatis di browser (localStorage).
- Pembaca: daftar isi, pencarian kata, tanda halaman, ukuran huruf, lebar baris, jarak baris, tema terang/sepia/gelap, layar penuh.
- Pintasan: `t` daftar isi, `/` cari, `b` tandai, `+`/`-` huruf, `f` layar penuh, `j`/`k` gulir, `Esc` tutup.
- Tombol **Bagikan** menampilkan alamat publik saat situs dibuka dari GitHub Pages, atau alamat Wi-Fi saat dijalankan lokal.

## Struktur

```
purnama-web/
  index.html          rak buku + pintu masuk
  reader.html         pembaca
  assets/             CSS, JS, font, ikon
  books/              teks buku yang sudah dibersihkan
  build_books.py      pembangun ulang books/ + manifest
  server.py           server statis + /api/info
  start.sh            nyalakan server lalu buka Brave
```

## Domain sendiri

`membacabukupurnama.com` belum terdaftar. Untuk memakainya:

1. Beli domain di registrar seperti Cloudflare Registrar, Porkbun, atau Namecheap (sekitar Rp170–250 ribu/tahun).
2. Tambahkan berkas `CNAME` berisi `membacabukupurnama.com` ke folder ini.
3. Di DNS registrar, arahkan apex `membacabukupurnama.com` ke empat A record GitHub Pages: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; dan `www` ke `purnamakilat207-beep.github.io`.
4. Di **Settings → Pages** repositori, isi Custom domain dan aktifkan **Enforce HTTPS**.

Sampai domain dibeli, alamat GitHub Pages di atas tetap bisa dipakai siapa saja.

## Sumber

- Standard Ebooks: Meditations, Tao Te Ching, Walden, The Problems of Philosophy, A Confession, Siddhartha, Moral Letters to Lucilius, Discourses, Notes from Underground, The Picture of Dorian Gray.
- Wikisumber Indonesia: Madilog, Aksi Massa, Gerpolek (Tan Malaka); puisi-puisi Chairil Anwar.
- Enchiridion: terjemahan Indonesia yang disusun untuk proyek ini.

Semua karya di sini sudah masuk domain publik. Situs ini menyimpan salinan teks untuk dibaca.
