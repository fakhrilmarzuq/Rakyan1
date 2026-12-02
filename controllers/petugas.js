const ExcelJS = require('exceljs');
const pool = require('../config/db');

const VALID_STATUS = [
    'belum_ditinjau',
    'perlu_komunikasi',
    'dirujuk_bk',
    'dalam_pendampingan',
    'selesai'
];

exports.getDashboard = async (req, res) => {
    try {
        const [rekapRows] = await pool.execute(`
            SELECT status, COUNT(*) AS jumlah
            FROM pengajuan
            GROUP BY status
        `);

        const stats = {
            belum_ditinjau: 0,
            perlu_komunikasi: 0,
            dirujuk_bk: 0,
            dalam_pendampingan: 0,
            selesai: 0
        };
        for (const r of rekapRows) {
            if (Object.prototype.hasOwnProperty.call(stats, r.status)) {
                stats[r.status] = Number(r.jumlah);
            }
        }

        const [allRows] = await pool.execute(`
            SELECT p.id, p.user_id, p.alamat, p.status_tinggal, p.kondisi_hunian,
                   p.kondisi_keluarga, p.kendala, p.lampiran, p.tipe_lampiran,
                   p.status, p.pesan_siswa, p.catatan_internal, p.updated_at,
                   u.nama, u.kelas, u.username
            FROM pengajuan p
            JOIN users u ON u.id = p.user_id
            ORDER BY p.id DESC
        `);

        const mapSiswa = new Map();
        for (const row of allRows) {
            if (!mapSiswa.has(row.user_id)) {
                mapSiswa.set(row.user_id, {
                    user_id: row.user_id,
                    nama: row.nama,
                    kelas: row.kelas,
                    username: row.username,
                    terbaru: row,
                    riwayat: []
                });
            }
            mapSiswa.get(row.user_id).riwayat.push(row);
        }

        const siswaList = Array.from(mapSiswa.values());

        return res.render('petugas/dashboard', {
            user: req.session.user,
            stats,
            siswaList,
            error: req.query.error || null,
            success: req.query.success || null
        });
    } catch (err) {
        console.error(err);
        return res.status(500).send('Gagal memuat dashboard petugas.');
    }
};

exports.getDetail = async (req, res) => {
    const pengajuanId = req.params.id;
    const petugasId = req.session.user.id;

    try {
        const [rows] = await pool.execute(
            `SELECT p.id, p.user_id, p.alamat, p.status_tinggal, p.kondisi_hunian,
                    p.kondisi_keluarga, p.kendala, p.lampiran, p.tipe_lampiran,
                    p.status, p.pesan_siswa, p.catatan_internal, p.updated_at,
                    u.nama, u.username, u.kelas
             FROM pengajuan p
             JOIN users u ON p.user_id = u.id
             WHERE p.id = ?`,
            [pengajuanId]
        );

        if (rows.length === 0) {
            return res.status(404).send('Data pengajuan tidak ditemukan.');
        }

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
            [petugasId, 'lihat', pengajuanId]
        );

        res.render('petugas/detail', {
            user: req.session.user,
            item: rows[0],
            error: req.query.error || null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Terjadi kesalahan pada server.');
    }
};

exports.postTindakLanjut = async (req, res) => {
    const pengajuanId = req.params.id;
    const petugasId = req.session.user.id;
    const { status, pesan_siswa, catatan_internal } = req.body;

    if (!VALID_STATUS.includes(status)) {
        return res.redirect(`/petugas/pengajuan/${pengajuanId}?error=Status tidak valid.`);
    }

    const pesanClean = pesan_siswa && pesan_siswa.trim() !== '' ? pesan_siswa.trim() : null;
    const catatanClean = catatan_internal && catatan_internal.trim() !== '' ? catatan_internal.trim() : null;

    try {
        await pool.execute(
            `UPDATE pengajuan
             SET status = ?, pesan_siswa = ?, catatan_internal = ?
             WHERE id = ?`,
            [status, pesanClean, catatanClean, pengajuanId]
        );

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
            [petugasId, 'ubah', pengajuanId]
        );

        res.redirect('/petugas/dashboard?success=Tindak lanjut berhasil disimpan.');
    } catch (err) {
        console.error(err);
        res.redirect(`/petugas/pengajuan/${pengajuanId}?error=Gagal memperbarui tindak lanjut.`);
    }
};

exports.exportExcel = async (req, res) => {
    const petugasId = req.session.user.id;

    try {
        const [rekap] = await pool.execute(
            'SELECT status, COUNT(*) AS total FROM pengajuan GROUP BY status'
        );

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Rekap Status Pengajuan');

        sheet.columns = [
            { header: 'Status Pengajuan', key: 'status', width: 28 },
            { header: 'Jumlah Pengajuan', key: 'total', width: 20 }
        ];

        const counts = {
            belum_ditinjau: 0,
            perlu_komunikasi: 0,
            dirujuk_bk: 0,
            dalam_pendampingan: 0,
            selesai: 0
        };

        rekap.forEach((row) => {
            counts[row.status] = Number(row.total);
        });

        Object.entries(counts).forEach(([statusKey, total]) => {
            sheet.addRow({
                status: statusKey.replace(/_/g, ' ').toUpperCase(),
                total
            });
        });

        await pool.execute(
            'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, NULL)',
            [petugasId, 'ekspor']
        );

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            'attachment; filename=Rekap_Status_Pengajuan.xlsx'
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (err) {
        console.error(err);
        res.status(500).send('Gagal mengekspor laporan.');
    }
};

exports.getLogs = async (req, res) => {
    try {
        const [logs] = await pool.execute(
            `SELECT a.id, u.nama, u.role, a.aksi, a.pengajuan_id, a.waktu
             FROM audit_log a
             JOIN users u ON a.user_id = u.id
             ORDER BY a.waktu DESC
             LIMIT 100`
        );

        res.render('petugas/logs', {
            user: req.session.user,
            logs
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Gagal memuat audit log.');
    }
};