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

Apps Script web app v1 was deployed and its public health endpoint returned the Legasi Akhir service response. Google OAuth is In production. The backend and repository are configured for LIVE, and Pages uses GitHub Actions. The admin Subject ID, Google login end-to-end, OTP delivery and a registration write still need live verification. Maybank is disabled.
