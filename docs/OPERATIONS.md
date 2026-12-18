# Operasi dan model data Legasi Akhir

## Komponen rasmi

- GitHub Pages menerbitkan `site/` dari `main` melalui GitHub Actions. `site/config.js` dalam Git ialah fallback `CLOSED`. Workflow menjana konfigurasi live menggunakan `LEGASI_AKHIR_ENDPOINT`, `LEGASI_AKHIR_GOOGLE_CLIENT_ID` dan `LEGASI_AKHIR_MODE`.
- Apps Script menjalankan `gas/Code.gs` dan manifest V8. Web app menggunakan deployment khusus Legasi Akhir, menjalankan sebagai pemilik dan membenarkan trafik ke endpoint. Backend menyemak setiap tindakan terlindung mengikut sesi, identiti dan pemilikan.
- Script Properties `SHEET`, `CLIENT`, `SECRET`, `ADMIN_SUB`, `MODE` dan `SLIP_SEQUENCE` digunakan untuk konfigurasi, pin admin dan penomboran. Simpan nilai peribadi di Apps Script. Menukar `SECRET` akan mengubah kunci identiti pemilik dan memerlukan migrasi.
- OAuth projek `legasi-akhir-2027` menggunakan origin GitHub Pages. Akaun admin ialah `shafielegacykelasmengaji@gmail.com` dan subjek mesti sepadan selepas pengikatan. Tempoh idle 60 minit peserta dan 30 minit admin. Sesi menggunakan cache Apps Script; eviction boleh memerlukan log masuk semula.
- Kod aktif hanya Google Sign-In. Manifest masih menyenaraikan skop penghantaran e-mel lama, walaupun aliran OTP telah dibuang. Sebarang pembersihan skop perlu disemak berasingan kerana boleh mengubah kebenaran deployment.

## Google Sheet khusus

| Tab | Data terlibat |
| --- | --- |
| `Peserta` | A ID dalaman, B kunci pemilik, C nama, D umur pada tarikh program, E telefon penjaga, F masa daftar, G e-mel, H JSON profil dan butiran bayaran, I nombor slip |
| `SlipBayaran` | A ID peserta, B waktu penghantaran, C format, D status, E dan seterusnya blok fail Base64 |
| `Audit` | Masa, tindakan, pengenal pemilik berbentuk HMAC |

Data disimpan dalam Google Sheet peribadi. Admin boleh melihat maklumat profil termasuk kecemasan, kesihatan dan bukti bayaran. Laporan ringkas memaparkan maklumat peserta dan status. Slip Pendaftaran dijana di frontend untuk cetak atau simpan PDF. Nombor slip dipaparkan sebagai empat angka sehingga `9999`, disimpan di lajur I, dan rekod lama tanpa nombor diisi di bawah lock. Nombor slip berbeza daripada ID dalaman dan nombor rujukan transaksi bank.

## Semakan dan rollback

1. Jalankan `node test/portal.cjs` menggunakan fixture sintetik. Semak hasil workflow GitHub sebelum mentafsir perubahan sebagai live.
2. Untuk rollback frontend, revert commit yang tepat di repo produk atau gunakan keluaran terdahulu yang sepadan. Frontend dan backend perlu menyokong kontrak yang sama.
3. Untuk rollback backend, guna versi pada deployment khusus Legasi Akhir. `MODE=CLOSED` menghentikan tindakan API; konfigurasi Pages juga perlu ditutup jika mahu paparan tutup konsisten.
4. Kekalkan data, audit, kaunter slip dan tab sejarah. Ambil backup peribadi sebelum migrasi. Elakkan restore snapshot lama tanpa semak kemasukan rekod selepas snapshot.
