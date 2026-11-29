# Membaca Buku Purnama — Ruang Baca

**15 buku, satu rak.** Filsafat, sastra, Stoikisme, puisi, dan pemikiran Indonesia — dibaca pelan-pelan, dipahami dalam-dalam.

![Membaca Buku Purnama](assets/og.png)

## Buka sekarang

```
https://purnamakilat207-beep.github.io/membacabukupurnama/
```

Tanpa akun, tanpa instalasi. Progres bacaan tersimpan otomatis di perangkat, jadi kamu bisa menutup tab dan melanjutkan kapan saja.

Repositori: [`purnamakilat207-beep/membacabukupurnama`](https://github.com/purnamakilat207-beep/membacabukupurnama)

## Isi rak

| No | Judul | Penulis | Tema | Bahasa |
|---:|---|---|---|---|
| 1 | **Enchiridion** | Epictetus | Stoikisme | ID |
| 2 | **Meditations** | Marcus Aurelius | Stoikisme | EN |
| 3 | **Tao Te Ching** | Laozi | Filsafat Timur | EN |
| 4 | **Walden** | Henry David Thoreau | Hidup Sederhana | EN |
| 5 | **The Problems of Philosophy** | Bertrand Russell | Filsafat | EN |
| 6 | **A Confession** | Leo Tolstoy | Pencarian Makna | EN |
| 7 | **Siddhartha** | Hermann Hesse | Filsafat Timur | EN |
| 8 | **Moral Letters to Lucilius** | Seneca | Stoikisme | EN |
| 9 | **Discourses** | Epictetus | Stoikisme | EN |
| 10 | **Notes from Underground** | Fyodor Dostoevsky | Sastra | EN |
| 11 | **The Picture of Dorian Gray** | Oscar Wilde | Sastra | EN |
| 12 | **Puisi Chairil Anwar** | Chairil Anwar | Puisi | ID |
| 13 | **Madilog** | Tan Malaka | Filsafat | ID |
| 14 | **Aksi Massa** | Tan Malaka | Politik | ID |
| 15 | **Gerpolek** | Tan Malaka | Politik | ID |

Urutan di atas adalah alur yang enak diikuti: mulai dari yang ringan, lalu masuk ke teks yang lebih panjang. Warna dan urutan membantu, bukan aturan — buka buku mana pun yang sedang menarik.

## Yang bisa dilakukan

- **Pintu masuk bertema kertas.** Nama pembaca disimpan di perangkat, tanpa akun dan tanpa data yang dikirim ke mana pun.
- **Rak yang bisa dicari.** Cari judul, penulis, atau tema; saring berdasarkan bahasa dan status bacaan.
- **Progres otomatis.** Halaman terakhir, persentase, dan buku yang sedang dibaca tersimpan di browser.
- **Pembaca yang nyaman.** Daftar isi, pencarian kata, tanda halaman, ukuran huruf, lebar baris, jarak baris, pilihan serif/sans, dan tiga tema: kertas, sepia, gelap.
- **Ilustrasi pembuka.** Setiap buku punya satu plat ilustrasi asli yang mengikuti temanya — pilar dan amphora untuk buku Stoik, bambu dan gunung untuk Tao Te Ching, peta Nusantara untuk Madilog — sehingga halaman pembuka tidak hanya berisi teks.
- **Terjemahan browser.** Buku berbahasa Inggris punya tombol **Terjemah** yang membuka buku di tab baru, tempat fitur terjemahan Brave/Chrome bisa membaca seluruh halaman.
- **Pintasan keyboard.** Membaca tanpa banyak klik.
- **Bagikan.** Tombol **Bagikan** menampilkan alamat publik saat dibuka dari GitHub Pages, atau alamat Wi-Fi saat dijalankan lokal.
- **Halaman 404 yang tetap ramah.** Tautan yang salah diarahkan kembali ke rak, dengan pilihan membuka buku acak.
- **Pratinjau tautan.** Kartu 1200×630 untuk tampilan yang rapi saat tautan dibagikan.
- **Responsif.** Tata letak diuji dari layar 320 px sampai desktop lebar.

## Cara membaca

1. Buka situs, lalu tulis nama atau panggilan — boleh dikosongkan.
2. Pilih buku dari rak, atau tekan **Mulai membaca** untuk melanjutkan buku terakhir.
3. Gunakan **Isi** untuk melompat antar bab, atau `/` untuk mencari kata di dalam buku.
4. Tekan **b** untuk menandai halaman, lalu atur huruf dan tema sesuai selera.
5. Progres tersimpan sendiri. Tutup tab, buka lagi, dan lanjutkan.

Buku berbahasa Inggris tetap nyaman dibaca dengan terjemahan browser. Tekan **Terjemah** di pembaca: buku terbuka di tab baru sebagai halaman utuh, lalu klik ikon terjemahan di bilah alamat Brave/Chrome — atau klik kanan halaman dan pilih **Terjemahkan ke bahasa Indonesia**. Cara ini dipakai karena isi buku di pembaca biasa berada di dalam bingkai yang tidak ikut diterjemahkan browser.

## Pintasan

| Tombol | Fungsi |
|---|---|
| `t` | Buka/tutup daftar isi |
| `/` | Cari di dalam buku |
| `b` | Tandai halaman |
| `+` / `-` | Perbesar / perkecil huruf |
| `f` | Layar penuh |
| `j` / `k` | Gulir ke bawah / atas |
| `Esc` | Tutup panel atau pencarian |

## Menjalankan di laptop

```bash
cd ~/purnama-web
./start.sh
```

Atau klik ikon **Membaca Buku Purnama** di desktop atau menu aplikasi. Alamat lokalnya:

```
http://membacabukupurnama.localhost:8000/
```

Nama `*.localhost` otomatis mengarah ke laptop ini, jadi tidak perlu mengingat angka IP.

Untuk berbagi di Wi-Fi yang sama, buka tombol **Bagikan** di pojok kanan atas. Alamat LAN akan muncul, misalnya `http://192.168.x.x:8000`. Biarkan server menyala selama orang lain membaca.

Server hanya butuh Python 3 dan tidak memasang apa pun. `server.py` melayani berkas statis sekaligus memberi informasi alamat LAN lewat `/api/info`.

## Struktur

```
purnama-web/
  index.html          rak buku + pintu masuk
  reader.html         pembaca
  404.html            halaman tautan yang tidak ditemukan
  assets/
    style.css         tampilan rak dan pintu masuk
    reader.css        tampilan pembaca
    book.css          tipografi halaman buku
    app.js            logika rak, pencarian, progres, pintu masuk
    reader.js         logika pembaca, daftar isi, pengaturan
    books.js          data buku untuk rak
    fonts/            Cormorant Garamond + Inter (self-hosted)
    og.png            pratinjau tautan 1200×630
  books/              teks buku yang sudah dibersihkan + manifest.json
  build_books.py      penyusun ulang halaman baca dan manifest
  server.py           server statis + /api/info
  start.sh            nyalakan server lalu buka browser
```

## Menambah atau memperbarui buku

`build_books.py` menyusun halaman baca di `books/` dan `books/manifest.json` dari sumber teks yang sudah disiapkan. Jalur sumber diatur di bagian atas skrip.

```bash
python3 build_books.py
```

Setiap buku menghasilkan satu halaman HTML mandiri, satu entri manifest, dan data untuk rak. Setelah build, muat ulang situs dan buku baru langsung muncul di rak.

## Publikasi

Situs ini adalah kumpulan berkas statis yang diterbitkan lewat **GitHub Pages** dari branch `main`.

```bash
git add -A
git commit -m "Perbarui ruang baca"
git push origin main
```

GitHub Pages membangun ulang situs secara otomatis dalam satu-dua menit. Tidak ada server aplikasi, database, atau proses build di sisi hosting — semua berkas sudah siap saji.

## Domain sendiri

Situs siap dipasang di domain sendiri, misalnya `membacabukupurnama.com`.

1. Daftarkan domain di registrar pilihanmu (Cloudflare Registrar, Porkbun, Namecheap, dan sejenisnya).
2. Tambahkan berkas `CNAME` berisi nama domain ke akar repositori.
3. Di DNS registrar, arahkan apex domain ke empat A record GitHub Pages:
   `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
   Arahkan `www` ke `purnamakilat207-beep.github.io` lewat CNAME.
4. Di **Settings → Pages**, isi **Custom domain** dan aktifkan **Enforce HTTPS**.

Setelah DNS aktif, alamat GitHub Pages tetap bekerja dan bisa dialihkan ke domain utama.

## Sumber & kredit

- **Standard Ebooks** — Meditations, Tao Te Ching, Walden, The Problems of Philosophy, A Confession, Siddhartha, Moral Letters to Lucilius, Discourses, Notes from Underground, The Picture of Dorian Gray.
- **Wikisumber Indonesia** — Madilog, Aksi Massa, Gerpolek (Tan Malaka); puisi-puisi Chairil Anwar.
- **Enchiridion** — terjemahan Indonesia yang disusun untuk proyek ini.
- **Cormorant Garamond** dan **Inter** — SIL Open Font License, disajikan dari folder `assets/fonts/`.

Semua karya sastra di sini sudah masuk domain publik. Situs menyimpan salinan teks agar bisa dibaca kapan saja, tanpa iklan dan tanpa skrip pelacak.

---

Dibuat untuk dibaca, bukan dikumpulkan.
