# Skop dan keputusan migrasi

## Daripada SL EventHub kepada Legasi Akhir 2027

| Perkara | Pelan asal SL EventHub | Skop Legasi Akhir |
| --- | --- | --- |
| Produk | Platform berbilang program Syafie Legacy | Portal pendaftaran satu program |
| Repo | `shafielegacy/sleventhub`, baseline `ede5328` | `shafielegacy/legasiakhir`, branch `main` |
| Program | Program boleh diurus melalui admin platform | Tarikh, yuran dan program ditetapkan untuk Legasi Akhir 2027 |
| Identiti | Pelan lama merangkumi Google dan OTP | Google Sign-In untuk penjaga dan admin. Akaun rasmi dan subjek Google dipinkan di backend untuk admin |
| Bayaran | Bayaran simulasi dahulu, integrasi bank kemudian | RM70 seorang, pindahan manual, bukti wajib dan semakan urus setia |
| Dokumen | eResit, QR dan eSijil dalam pelan asal | Slip pendaftaran A4, nombor 4 angka, status hidup |
| Operasi | Modul multi-program, kehadiran dan peranan platform | Senarai peserta, semakan bukti bayaran, laporan dan muat semula di tempat |
| Sumber | Sumber staging EventHub | Google Cloud, Google Sheet, folder Drive dan Apps Script khusus Legasi Akhir |

Legasi Akhir menggunakan EventHub sebagai baseline awal. Pemisahan telah dipush ke repo destinasi melalui [PR Legasi Akhir #1](https://github.com/shafielegacy/legasiakhir/pull/1). Butiran program yang ditetapkan dalam kod adalah keputusan skop produk khusus satu acara. Semakan [PR SL EventHub #1](https://github.com/shafielegacy/sleventhub/pull/1), program dinamik, scanner QR iPhone, CSV, eResit kewangan dan eSijil perlu ditangani sebagai tugasan berasingan jika diluluskan. Tiada kebergantungan release Legasi Akhir kepada merge PR tersebut.

## Aliran aktif

1. Penjaga baca panduan dan hubungi Ustaz Shafie melalui WhatsApp untuk butiran akaun bank.
2. Penjaga buat pindahan RM70 seorang dan simpan bukti, kemudian log masuk Google.
3. Portal fokus pada borang enam bahagian. Input MyKid atau MyKad diformat sebagai 12 digit, dan backend mengira umur pada tarikh program. Nombor penuh tidak dihantar. Hanya enam digit tarikh lahir dihantar untuk semakan dan hanya umur disimpan.
4. Bukti JPG, PNG atau PDF sehingga 1 MiB wajib ketika daftar. Permohonan dan bukti berada dalam rekod khusus Legasi Akhir. Slip pendaftaran memaparkan nombor 4 angka dan status menunggu pengesahan.
5. Admin boleh buka slip pendaftaran, muat turun fail bukti bayaran secara berasingan, sahkan atau tolak bukti, semak laporan dan muat semula tanpa reload. Selepas penolakan penjaga boleh hantar bukti baharu.

Pembayaran automatik Maybank, M2E dan JomPAY kekal di luar sistem aktif. Sebarang integrasi menunggu kelulusan serta spesifikasi bank, termasuk format rujukan, cara menerima data transaksi dan penyelarasan pembayaran.
