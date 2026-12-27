# Legasi Akhir 2027

Portal pendaftaran khusus **satu program Legasi Akhir 2027**. Program berlangsung 23 Januari 2027 di Masjid At-Taqwa, Masjid Tanah. Yuran RM70 seorang dan peserta mesti genap 10 tahun pada hari program.

- [Portal rasmi](https://shafielegacy.github.io/legasiakhir/)
- [Skop, migrasi dan keputusan](docs/PROJECT_SCOPE.md)
- [Checkpoint live serta bukti QC](docs/CHECKPOINT.md)
- [Operasi, data dan rollback](docs/OPERATIONS.md)

## Status semasa

PWA **1.4.3** (27 Dis 2026: kad akaun bank Maybank Syafie Legacy, langkah daftar berwarna, kad log masuk Google lebih besar, footer, loading & popup 3D) dan Apps Script **v9** (deployment aktif, sama dengan `gas/Code.gs`). QC 18 Disember 2026: sedia dengan syarat. Butiran dalam [CHECKPOINT](docs/CHECKPOINT.md).

## Mula QC

Buka repo `shafielegacy/legasiakhir`, branch `main`. Frontend dalam `site/`, backend Apps Script dalam `gas/`, dan fixture sintetik dalam `test/`. Branch awal serta repo `shafielegacy/sleventhub` menerangkan sejarah asal. Keputusan QC untuk keluaran ini perlu berdasarkan kod repo Legasi Akhir.

```sh
node test/portal.cjs
```

Laporan QC hendaklah membezakan fakta yang disahkan pada portal live daripada keputusan simulasi. Pengujian dengan data sebenar perlu menjaga privasi peserta dan tidak boleh membuat bayaran atau menghantar rekod tanpa kebenaran.
