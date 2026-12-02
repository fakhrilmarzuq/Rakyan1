# Aplikasi Pendataan Kondisi & Dukungan Siswa

Aplikasi web berbasis **Node.js**, **Express**, **EJS**, **Tailwind CSS**, dan **MySQL** dengan arsitektur **MVC (Model–View–Controller)** untuk pendataan kondisi siswa, tindak lanjut pendampingan, pelaporan rekapitulasi, serta pencatatan jejak aktivitas (*audit log*).

---

## 1. Prasyarat & Persiapan Lingkungan

Pastikan komponen berikut sudah terpasang dan berjalan:
* **Node.js** (disarankan v18 atau lebih baru)
* **MySQL** (misalnya melalui Laragon)
* **Database** `db_pendataan_siswa` yang sudah di-import dari skema database serta diisi data awal melalui `seed.js`

### Konfigurasi File `.env`
Buat file `.env` di folder utama proyek (`C:\siswaw\.env`), lalu isi dengan konfigurasi berikut:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=db_pendataan_siswa
SESSION_SECRET=rahasia_asesmen_rpl_2026
```

---

## 2. Menjalankan Aplikasi

1. Buka terminal di folder utama proyek (`C:\siswaw`).
2. Pastikan dependensi sudah terpasang (`npm install`) dan data awal sudah di-seed (`node seed.js`).
3. Jalankan server aplikasi:
   ```bash
   node server.js
   ```
4. Buka browser dan akses alamat:
   ```text
   http://localhost:3000
   ```

---

## 3. Panduan Penggunaan Berdasarkan Peran (Role)

### A. Login & Logout
1. Pada halaman **Masuk ke Akun** (`/login`), masukkan `username` dan `password` akun yang terdaftar di sistem.
2. Klik **Masuk** untuk diarahkan otomatis ke dashboard sesuai peran:
   * Akun **Siswa** diarahkan ke `/siswa/dashboard`.
   * Akun **Petugas** diarahkan ke `/petugas/dashboard`.
3. Setiap login berhasil dicatat otomatis ke dalam tabel `audit_log`.
4. Untuk keluar dari sistem, klik tombol **Logout** di bagian navigasi atas.

---

### B. Panduan Penggunaan untuk Siswa (`/siswa/dashboard`)

1. **Mengisi / Memperbarui Formulir Kondisi Siswa:**
   * Isi **Alamat Tempat Tinggal Saat Ini** (wajib diisi).
   * Pilih **Status Tinggal**, **Kondisi Hunian**, dan **Kondisi Keluarga** (tersedia pilihan *"Tidak ingin menjawab"* untuk kenyamanan siswa).
   * Tuliskan **Kendala** apabila ada hal yang ingin diceritakan (bersifat opsional).
   * Klik **Kirim Data Kondisi** atau **Simpan Perubahan**.
   * Setiap penyimpanan/perubahan dicatat ke `audit_log` dengan aksi `ubah`.

2. **Memantau Status Dukungan & Pesan Pendamping:**
   * Pada panel **Status Dukungan**, siswa dapat melihat status tindak lanjut terkini (misalnya `belum_ditinjau`, `perlu_komunikasi`, `dirujuk_bk`, `dalam_pendampingan`, atau `selesai`) serta **Pesan dari Pendamping**.
   * **Catatan internal petugas** tidak ditampilkan pada halaman siswa demi menjaga kerahasiaan asesmen internal.

---

### C. Panduan Penggunaan untuk Petugas

1. **Dashboard Rekapitulasi & Daftar Pengajuan (`/petugas/dashboard`):**
   * Melihat ringkasan jumlah pengajuan berdasarkan status tindak lanjut.
   * Melihat tabel daftar pengajuan siswa yang masuk beserta status dan waktu pembaruannya.

2. **Melihat Detail & Memberikan Tindak Lanjut (`/petugas/pengajuan/:id`):**
   * Klik **Detail & Tindak Lanjut** pada salah satu pengajuan siswa (membuka halaman ini akan mencatat aksi `lihat` pada `audit_log`).
   * Periksa detail kondisi siswa dan kendala yang disampaikan.
   * Atur **Status Pengajuan**, isi **Pesan untuk Siswa** (akan terlihat oleh siswa di dashboard siswa), dan isi **Catatan Internal Petugas** (khusus internal petugas/BK dan tidak tampil ke siswa).
   * Klik **Simpan Tindak Lanjut** (mencatat aksi `ubah` pada `audit_log`).

3. **Ekspor Laporan Excel (`/petugas/export`):**
   * Klik tombol **Ekspor Laporan Excel (.xlsx)** di dashboard petugas untuk mengunduh file `Rekap_Status_Pengajuan.xlsx` berisi jumlah pengajuan per status.
   * Proses ekspor tercatat otomatis di `audit_log` dengan aksi `ekspor`.

4. **Memantau Audit Log (`/petugas/logs`):**
   * Buka menu **Audit Log** pada navigasi atas untuk melihat riwayat aktivitas pengguna (waktu, nama pengguna, peran, jenis aksi `login`/`lihat`/`ubah`/`ekspor`, serta ID pengajuan terkait).

---

## 4. Hak Akses & Keamanan Dasar

* Rute siswa (`/siswa/*`) hanya dapat diakses oleh pengguna dengan peran `siswa`.
* Rute petugas (`/petugas/*`) hanya dapat diakses oleh pengguna dengan peran `petugas`.
* Percobaan akses lintas peran akan ditolak dengan status `403 Akses Ditolak`.