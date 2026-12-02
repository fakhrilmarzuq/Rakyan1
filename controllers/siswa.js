const pool = require('../config/db');

const VALID_TINGGAL = [
    'bersama_orang_tua',
    'wali_keluarga',
    'kos',
    'lainnya',
    'tidak_ingin_menjawab'
];

const VALID_HUNIAN = [
    'layak',
    'cukup',
    'perlu_perbaikan',
    'tidak_ingin_menjawab'
];

const VALID_KELUARGA = [
    'tinggal_dengan_orang_tua',
    'salah_satu_orang_tua',
    'wali_keluarga',
    'lainnya',
    'tidak_ingin_menjawab'
];

exports.getDashboard = async (req, res) => {
    const userId = req.session.user.id;

    try {
        const [rows] = await pool.execute(
            `SELECT id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga,
                    kendala, lampiran, tipe_lampiran, status, pesan_siswa, updated_at
             FROM pengajuan
             WHERE user_id = ?
             ORDER BY id DESC`,
            [userId]
        );

        const pengajuan = rows.length > 0 ? rows[0] : null;

        if (pengajuan) {
            await pool.execute(
                'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
                [userId, 'lihat', pengajuan.id]
            );
        }

        res.render('siswa/dashboard', {
            user: req.session.user,
            pengajuan,
            daftarPengajuan: rows,
            error: req.query.error || null,
            success: req.query.success || null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Terjadi kesalahan pada server.');
    }
};

exports.postPengajuan = async (req, res) => {
    const userId = req.session.user.id;
    const {
        alamat,
        status_tinggal,
        kondisi_hunian,
        kondisi_keluarga,
        kendala
    } = req.body || {};

    const alamatClean = (alamat || '').trim();
    const tinggalClean = VALID_TINGGAL.includes(status_tinggal) ? status_tinggal : 'tidak_ingin_menjawab';
    const hunianClean = VALID_HUNIAN.includes(kondisi_hunian) ? kondisi_hunian : 'tidak_ingin_menjawab';
    const keluargaClean = VALID_KELUARGA.includes(kondisi_keluarga) ? kondisi_keluarga : 'tidak_ingin_menjawab';
    const kendalaClean = (kendala || '').trim() || null;

    if (!alamatClean) {
        return res.redirect('/siswa/dashboard?error=' + encodeURIComponent('Alamat tempat tinggal wajib diisi.'));
    }

    let lampiran = null;
    let tipeLampiran = null;

    if (req.file) {
        lampiran = req.file.filename;
        tipeLampiran = req.file.mimetype.startsWith('video/') ? 'video' : 'gambar';
    }

    try {
        const [insertResult] = await pool.execute(
            `INSERT INTO pengajuan
             (user_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, lampiran, tipe_lampiran, status, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'belum_ditinjau', NOW())`,
            [
                userId,
                alamatClean,
                tinggalClean,
                hunianClean,
                keluargaClean,
                kendalaClean,
                lampiran,
                tipeLampiran
            ]
        );

        const targetPengajuanId = insertResult.insertId;

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
            [userId, 'ubah', targetPengajuanId]
        );

        return res.redirect('/siswa/dashboard?success=' + encodeURIComponent('Pengajuan baru berhasil dikirim.'));
    } catch (err) {
        console.error(err);
        return res.status(500).send('Gagal menyimpan pengajuan.');
    }
};