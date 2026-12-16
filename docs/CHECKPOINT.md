# Legasi Akhir 2027 checkpoint

Portal ini menggunakan SL EventHub 0.2.2 (`ede5328`) sebagai sumber reka bentuk dan aliran awal. Kod Legasi Akhir sehingga `b693ded` menyediakan auth Google/OTP, pengasingan data, admin Google sahaja, dan runtime CLOSED/LIVE. Laluan operasi menggunakan tab `Peserta` dan `Audit`. Tab QA lama dikekalkan.

## Disahkan

- Folder Drive dan Google Sheet khusus disahkan pada akaun rasmi. Apps Script terikat sedia ada digunakan semula. Kod dan manifest dimuat naik ke projek tersebut.
- Projek Google Cloud khusus `legasi-akhir-2027` telah dicipta. Persediaan skrin persetujuan OAuth sedang berjalan.
- Workflow GitHub menjalankan ujian sintetik auth dan pendaftaran. Pelaksanaan Node bagi checkpoint awal lulus dengan fixtures tempatan.

## Menunggu sambungan

Endpoint Apps Script dan penerbitan portal awam belum disahkan. Lengkapkan klien OAuth, pasang Script Properties, sahkan deployment dan log masuk/penulisan Sheet melalui portal live, kemudian rekod versi deployment. Pembayaran Maybank kekal di luar skop sehingga diluluskan.

## OAuth and Apps Script configuration

Google Auth Platform branding is configured in the dedicated Cloud project. The Web OAuth client exists with the Pages JavaScript origin. The dedicated bound Apps Script has the database ID, public client ID and private signing key configured. The server remains CLOSED. Public transport deployment and verified admin subject configuration are pending. No live Google sign-in, OTP email or spreadsheet write has been verified.

## Live cutover · 17 Disember 2026

Apps Script web app v1 was deployed and its public health endpoint returned the Legasi Akhir service response. Google OAuth is In production. The backend and repository are configured for LIVE, and Pages uses GitHub Actions. The official Google admin sign-in completed in Chrome and the dashboard showed zero registrations. Apps Script v2 uses the same endpoint, with access Anyone and a subject pinned after verified sign-in by the official account. Participant Google login, OTP delivery and a registration write remain unverified on the live site. Maybank is disabled.

## PWA, syarat umur dan slip bank

Backend v3 memeriksa umur pada 23 Januari 2027 melalui enam digit tarikh lahir. IC penuh tidak dihantar dan hanya umur disimpan. Slip JPG, PNG dan PDF sehingga 1 MB disimpan dalam tab peribadi `SlipBayaran`, disemak admin rasmi dan boleh dihantar semula selepas penolakan. Tiada transaksi automatik. Ujian simulasi meliputi ambang umur, pemilikan slip dan keputusan semakan.

## Google sahaja

Apps Script v4 menggunakan Google Sign-In bagi penjaga dan pentadbir. Laluan API penghantaran dan pengesahan OTP telah dibuang. Portal PWA 1.1.1 memaparkan log masuk Google sahaja.

## Permohonan dengan slip wajib

Apps Script v5 memerlukan bukti bayaran sah semasa pendaftaran. Portal 1.1.2 memformat MyKad/MyKid 12 digit sebagai YYMMDD-XX-XXXX dan menjana Slip Pendaftaran berstatus Menunggu pengesahan pendaftaran. Slip boleh dicetak atau disimpan sebagai PDF.

## Borang penjaga dan peranan Google

Apps Script v6 memilih peranan melalui identiti Google disahkan dan pin subjek bagi akaun admin. Portal 1.2.0 menyusun borang dalam enam seksyen berpandukan Generasi Sunnah. Butiran tambahan disimpan sebagai JSON pada lajur H tab Peserta dan hanya disertakan dalam respons admin. Rekod lama kekal boleh dibuka.
