const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seed() {
    try {
        // Hash password menggunakan bcrypt (salt rounds = 10)
        const passwordSiswa = await bcrypt.hash('siswa123', 10);
        const passwordPetugas = await bcrypt.hash('petugas123', 10);

        // Data akun dummy: [nama, username, password_hash, role, kelas]
        const users = [
            ['Budi Santoso ', 'siswa1', passwordSiswa, 'siswa', 'XI RPL A'],
            ['Siti Aminah ', 'siswa2', passwordSiswa, 'siswa', 'XI RPL B'],
            ['Bu Rina BK ', 'petugas1', passwordPetugas, 'petugas', null]
        ];

        for (const user of users) {
            // INSERT IGNORE agar tidak error jika skrip dijalankan lebih dari sekali
            await pool.execute(
                'INSERT IGNORE INTO users (nama, username, password, role, kelas) VALUES (?, ?, ?, ?, ?)',
                user
            );
        }

        console.log('Seed berhasil dijalankan! Daftar akun dummy:');
        console.log('1. Siswa 1 : username = siswa1   | password = siswa123');
        console.log('2. Siswa 2 : username = siswa2   | password = siswa123');
        console.log('3. Petugas : username = petugas1 | password = petugas123');

        process.exit(0);
    } catch (err) {
        console.error('Gagal menjalankan seed:', err);
        process.exit(1);
    }
}

seed();