const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();

// 설정
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(
    session({
        secret: 'secretKey',
        resave: false,
        saveUninitialized: true,
    })
);

// 전역 변수 설정 (로그인 정보 뷰에서 사용)
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// 라우터 등록>
app.use('/', require('./routes/index'));
app.use('/board', require('./routes/board'));
app.use('/notice', require('./routes/notice.js'));
app.use('/admin', require('./routes/admin'));

app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});
