const router = require('express').Router();
const db = require('../db');

// 메인 (로그인 화면)
router.get('/', (req, res) => {
    if (req.session.user) return res.redirect('/board');
    res.render('login');
});

// 로그인 처리
router.post('/login', (req, res) => {
    const { login_id, password } = req.body;
    // 평문 비교
    db.query(
        'SELECT * FROM users WHERE login_id = ? AND password = ?',
        [login_id, password],
        (err, results) => {
            if (results.length > 0) {
                req.session.user = results[0];
                res.redirect('/board');
            } else {
                res.send(
                    '<script>alert("아이디/비번 확인");history.back();</script>'
                );
            }
        }
    );
});

// 회원가입 화면
router.get('/signup', (req, res) => {
    res.render('signup');
});

// 회원가입 처리
router.post('/signup', (req, res) => {
    const { login_id, password, user_name } = req.body;
    db.query(
        'INSERT INTO users (login_id, password, user_name) VALUES (?, ?, ?)',
        [login_id, password, user_name],
        (err) => {
            if (err)
                return res.send(
                    '<script>alert("가입 실패(ID 중복 등)");history.back();</script>'
                );
            res.redirect('/');
        }
    );
});
// 마이페이지 (내 글 목록 보기)
router.get('/mypage', (req, res) => {
    if (!req.session.user) {
        return res.send(
            '<script>alert("로그인이 필요합니다."); location.href="/";</script>'
        );
    }

    const userId = req.session.user.user_id;

    // 1. 내가 쓴 자유게시판 글 조회
    db.query(
        'SELECT * FROM boards WHERE user_id = ? ORDER BY board_id DESC',
        [userId],
        (err, myBoards) => {
            if (err) throw err;

            // 2. 내가 쓴 공지사항 글 조회 (관리자일 경우만 데이터가 있겠지만 쿼리는 동일하게 수행)
            db.query(
                'SELECT * FROM notices WHERE user_id = ? ORDER BY notice_id DESC',
                [userId],
                (err, myNotices) => {
                    if (err) throw err;

                    // 3. 뷰 렌더링
                    res.render('mypage', { myBoards, myNotices });
                }
            );
        }
    );
});

// 로그아웃
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

module.exports = router;
