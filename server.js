const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/ruter');
const siswaRoutes = require('./routes/siswaruter');
const petugasRoutes = require('./routes/petugasruter');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(
    session({
        secret: process.env.SESSION_SECRET || 'rahasia_asesmen_rpl_2026',
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true, maxAge: 3600000 }
    })
);

app.get('/', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    return res.redirect(
        req.session.user.role === 'petugas' ? '/petugas/dashboard' : '/siswa/dashboard'
    );
});

app.use('/', authRoutes);
app.use('/siswa', siswaRoutes);
app.use('/petugas', petugasRoutes);

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).send('Ukuran file terlalu besar (maksimal 30 MB).');
        }
        return res.status(400).send(`Gagal mengunggah file: ${err.message}`);
    }

    if (err) {
        return res.status(400).send(err.message);
    }

    next();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});