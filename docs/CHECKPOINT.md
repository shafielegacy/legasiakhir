# Checkpoint Legasi Akhir 2027

Dikemas kini **18 Disember 2026, 21:05 MYT**.

| Komponen | Baseline atau bukti |
| --- | --- |
| Repo sumber | `shafielegacy/sleventhub` pada `ede5328`, rujukan sejarah |
| Repo produk | `shafielegacy/legasiakhir`, `main` |
| Baseline kod untuk QC | [cbe9c3c](https://github.com/shafielegacy/legasiakhir/commit/cbe9c3c) |
| Frontend dalam repo | PWA **1.4.2** (`sw.js`, `index.html`). Paparan live GitHub Pages belum disemak semula dalam sesi ini |
| Backend live | Deployment aktif Apps Script **Version 9**, 18 Disember 2026, 17:15 MYT. Disahkan di Manage deployments pada 18 Disember 2026. `Code.gs` dalam editor sama bait demi bait dengan `gas/Code.gs` repo (SHA-256 `321a1423…`) |
| Google OAuth | Klien khusus Legasi Akhir diterbitkan. Log masuk penjaga dan admin disahkan dalam sesi operasi terdahulu |
| Pendaftaran live | Ujian dummy pengguna menunjukkan permohonan diterima, slip dijana dan admin meluluskan rekod tersebut |
| CI dan ujian tempatan | `node test/portal.cjs` pada `cbe9c3c` lulus dua kumpulan ujian dengan fixtures Google, Sheets dan DOM |
| Laporan admin | Paparan laporan dan muat semula di tempat telah disemak dalam sesi admin live |
| Bayaran | Pindahan manual dengan bukti wajib. Maybank automatik, M2E dan JomPAY masih belum diintegrasikan |

Tiada data peribadi sebenar atau fail bukti bayaran disalin ke dokumentasi. Bukti penggunaan dummy terdahulu tidak meliputi semua kombinasi telefon, saiz fail, pemulihan sesi atau perlumbaan permintaan. QC untuk versi semasa mesti mengasingkan pemerhatian live, simulasi dan perkara yang belum disemak.

## Susulan QC Claude · 18 Disember 2026

Apps Script v9 dan frontend PWA 1.4.2. Cubaan pendaftaran semula oleh penjaga yang sama mendapatkan slip sedia ada jika nama, umur dan telefon sepadan. Nama peserta boleh mengandungi `@`. Kegagalan mendapatkan lock memulangkan `BUSY`, dengan mesej cuba lagi tanpa mengosongkan borang. Ujian fixture lulus untuk respons pendua, nama `@` dan laluan `BUSY` sintetik. Persaingan lock sebenar belum diuji.

## Keputusan QC semula · 18 Disember 2026

Keputusan: **sedia dengan syarat**.

| Semakan | Keputusan |
| --- | --- |
| Pendaftaran pendua membuka semula slip sedia ada (`DUPLICATE`) | LULUS, kod dan fixture |
| Lock gagal memulangkan `BUSY`, borang tidak dikosongkan | LULUS, fixture sintetik |
| Nama peserta dengan `@` | LULUS, kod dan fixture |
| Deployment aktif ialah v9 dan sama dengan repo | LULUS, disemak di editor Apps Script |
| Ujian serentak sebenar pada Apps Script | Pemilik menjalankan ujian pada 18 Disember 2026. Keputusan belum direkod di sini |

### Perbezaan manifest

Manifest dalam editor Apps Script berbeza sedikit daripada `gas/appsscript.json`: zon masa `Asia/Singapore` (repo `Asia/Kuala_Lumpur`, kedua-duanya UTC+8) dan blok `webapp` (`USER_DEPLOYING`, `ANYONE_ANONYMOUS`) yang tiada dalam repo. Kod menggunakan `Asia/Kuala_Lumpur` secara eksplisit, jadi tiada kesan tingkah laku. Selaraskan dalam keluaran backend seterusnya.
