# Legasi Akhir 2027

Portal pendaftaran khusus Legasi Akhir 2027. Fail web berada dalam `site/` dan backend dalam `gas/`. Peserta log masuk melalui Google atau OTP e-mel. Admin menggunakan Google sahaja melalui akaun rasmi `shafielegacykelasmengaji@gmail.com` dengan Google Subject ID yang dipadankan pada pelayan. Pembayaran Maybank belum diaktifkan.

## Sambungan live

1. Guna folder Drive, Google Sheet dan Apps Script terikat khusus Legasi Akhir 2027. Simpan pendaftaran dalam tab `Peserta` dan audit dalam tab `Audit`. Tab QA lama kekal sebagai rekod sejarah.
2. Siapkan skrin persetujuan dan klien OAuth Web dalam projek Google Cloud `legasi-akhir-2027`. Tetapkan origin kepada hos portal sebenar, contohnya `https://shafielegacy.github.io` untuk GitHub Pages.
3. Konfigurasikan Script Properties `SHEET`, `CLIENT`, `SECRET` dan `ADMIN_SUB`. Gunakan secret rawak unik dan padankan subjek daripada identiti Google rasmi yang telah disahkan. Simpan semua nilai peribadi dalam Apps Script. Putaran secret memerlukan migrasi identiti pemilik rekod.
4. Terbitkan Apps Script sebagai web app versi tertentu dan semak skop Google Sheets, panggilan Google serta e-mel OTP. Selepas konfigurasi disahkan, tetapkan `MODE=LIVE` dan isi klien awam, endpoint dan mod `LIVE` pada konfigurasi frontend deployed. Semak log masuk dan pendaftaran pada portal live. Semak bahawa Google admin selain akaun rasmi ditolak.
5. Pulihkan `MODE=CLOSED` untuk menghentikan permintaan API. Pulihkan konfigurasi frontend tertutup dan gunakan sejarah Git serta versi Apps Script untuk rollback. Kekalkan data dan audit dalam Sheet.

Sesi tamat selepas 60 minit tanpa aktiviti untuk peserta dan 30 minit untuk admin. OTP sah lima minit, sekali guna, maksimum lima percubaan, dengan sela penghantaran semula 60 saat.

## Pemeriksaan kod

Jalankan `node test/portal.cjs`. CI menggunakan data sintetik. Status sambungan semasa direkodkan dalam [checkpoint](docs/CHECKPOINT.md).

### GitHub Pages

Set Pages source to GitHub Actions. Set repository variables `LEGASI_AKHIR_ENDPOINT`, `LEGASI_AKHIR_GOOGLE_CLIENT_ID` and `LEGASI_AKHIR_MODE=LIVE` after the dedicated deployment and OAuth client are ready. The workflow publishes only `site/` from `main`. With no launch mode it publishes the closed configuration. Keep Script Properties and participant data out of GitHub.
