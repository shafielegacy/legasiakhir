# Checkpoint Legasi Akhir 2027

Dikemas kini **18 Disember 2026 (MYT)**.

| Komponen | Baseline atau bukti |
| --- | --- |
| Repo sumber | `shafielegacy/sleventhub` pada `ede5328`, rujukan sejarah |
| Repo produk | `shafielegacy/legasiakhir`, `main` |
| Baseline kod untuk QC | [ddea7f5](https://github.com/shafielegacy/legasiakhir/commit/ddea7f59d0583133f3cd331399b96161aedaf06a) |
| Frontend live terakhir disemak | GitHub Pages PWA **1.4.1**, tema Clay Ceria, fokus borang selepas log masuk penjaga |
| Backend live terakhir diterbitkan dalam sesi kerja | Apps Script **v8** pada 17 Disember 2026, ketika nombor slip empat angka ditambah. Sahkan versi aktif sebelum perubahan seterusnya |
| Google OAuth | Klien khusus Legasi Akhir diterbitkan. Log masuk penjaga dan admin disahkan dalam sesi operasi terdahulu |
| Pendaftaran live | Ujian dummy pengguna menunjukkan permohonan diterima, slip dijana dan admin meluluskan rekod tersebut |
| CI dan ujian tempatan | `node test/portal.cjs` pada baseline di atas lulus dua kumpulan ujian dengan fixtures Google, Sheets dan DOM |
| Laporan admin | Paparan laporan dan muat semula di tempat telah disemak dalam sesi admin live |
| Bayaran | Pindahan manual dengan bukti wajib. Maybank automatik, M2E dan JomPAY masih belum diintegrasikan |

Tiada data peribadi sebenar atau fail bukti bayaran disalin ke dokumentasi. Bukti penggunaan dummy terdahulu tidak meliputi semua kombinasi telefon, saiz fail, pemulihan sesi atau perlumbaan permintaan. QC untuk versi semasa mesti mengasingkan pemerhatian live, simulasi dan perkara yang belum disemak.

## Susulan QC Claude · 18 Disember 2026

Apps Script v9 dan frontend PWA 1.4.2. Cubaan pendaftaran semula oleh penjaga yang sama mendapatkan slip sedia ada jika nama, umur dan telefon sepadan. Nama peserta boleh mengandungi `@`. Kegagalan mendapatkan lock memulangkan `BUSY`, dengan mesej cuba lagi tanpa mengosongkan borang. Ujian fixture lulus untuk respons pendua, nama `@` dan laluan `BUSY` sintetik. Persaingan lock sebenar belum diuji.
