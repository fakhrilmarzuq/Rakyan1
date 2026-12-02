const bcrypt = require('bcryptjs');
const pool = require('../config/db');

exports.getLogin = (req, res) => {
    if (req.session.user) {
        return res.redirect(
            req.session.user.role === 'petugas' ? '/petugas/dashboard' : '/siswa/dashboard'
        );
    }
    res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.render('login', { error: 'Username dan password wajib diisi.' });
    }

    try {
        const [rows] = await pool.execute(
            'SELECT id, nama, username, password, role, kelas FROM users WHERE username = ?',
            [username.trim()]
        );

        if (rows.length === 0) {
            return res.render('login', { error: 'Username atau password salah.' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.render('login', { error: 'Username atau password salah.' });
        }

        req.session.user = {
            id: user.id,
            nama: user.nama,
            username: user.username,
            role: user.role,
            kelas: user.kelas
        };

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, NULL)',
            [user.id, 'login']
        );

        return res.redirect(
            user.role === 'petugas' ? '/petugas/dashboard' : '/siswa/dashboard'
        );
    } catch (err) {
        console.error(err);
        res.status(500).send('Terjadi kesalahan pada server.');
    }
};

exports.getRegister = (req, res) => {
    if (req.session.user) {
        return res.redirect(
            req.session.user.role === 'petugas' ? '/petugas/dashboard' : '/siswa/dashboard'
        );
    }
    res.render('register', { error: null, old: {} });
};

exports.postRegister = async (req, res) => {
    const { nama, kelas, username, password, konfirmasi_password } = req.body;

    const namaClean = (nama || '').trim();
    const kelasClean = (kelas || '').trim();
    const usernameClean = (username || '').trim();

    if (!namaClean || !kelasClean || !usernameClean || !password || !konfirmasi_password) {
        return res.render('register', {
            error: 'Semua kolom wajib diisi.',
            old: { nama: namaClean, kelas: kelasClean, username: usernameClean }
        });
    }

    if (/\s/.test(usernameClean)) {
        return res.render('register', {
            error: 'Username tidak boleh mengandung spasi.',
            old: { nama: namaClean, kelas: kelasClean, username: usernameClean }
        });
    }

    if (password.length < 6) {
        return res.render('register', {
            error: 'Password minimal 6 karakter.',
            old: { nama: namaClean, kelas: kelasClean, username: usernameClean }
        });
    }

    if (password !== konfirmasi_password) {
        return res.render('register', {
            error: 'Konfirmasi password tidak cocok.',
            old: { nama: namaClean, kelas: kelasClean, username: usernameClean }
        });
    }

    try {
        const [existing] = await pool.execute(
            'SELECT id FROM users WHERE username = ?',
            [usernameClean]
        );

        if (existing.length > 0) {
            return res.render('register', {
                error: 'Username sudah terdaftar, silakan gunakan username lain.',
                old: { nama: namaClean, kelas: kelasClean, username: usernameClean }
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await pool.execute(
            'INSERT INTO users (nama, username, password, role, kelas) VALUES (?, ?, ?, ?, ?)',
            [namaClean, usernameClean, hashedPassword, 'siswa', kelasClean]
        );

        req.session.user = {
            id: result.insertId,
            nama: namaClean,
            username: usernameClean,
            role: 'siswa',
            kelas: kelasClean
        };

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, NULL)',
            [result.insertId, 'login']
        );

        return req.session.save(() => {
            return res.redirect('/siswa/dashboard');
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Terjadi kesalahan pada server.');
    }
};
  

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
};