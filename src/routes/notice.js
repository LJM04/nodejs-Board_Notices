const router = require('express').Router();
const db = require('../db');

// 로그인 체크
const isLogin = (req, res, next) => {
    if (!req.session.user)
        return res.send(
            '<script>alert("로그인이 필요합니다."); location.href="/";</script>'
        );
    next();
};

// 글쓰기 권한 체크 (관리자 OR 권한 보유자)
const canWriteNotice = (req, res, next) => {
    const user = req.session.user;
    if (user && (user.login_id === 'admin' || user.can_post_notice === 1)) {
        next();
    } else {
        res.send(
            '<script>alert("공지사항 작성 권한이 없습니다."); history.back();</script>'
        );
    }
};

// 1. 목록 조회
router.get('/', isLogin, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const searchType = req.query.searchType || 'title';
    const keyword = req.query.keyword || '';
    const limit = 10;
    const offset = (page - 1) * limit;

    let sql =
        'SELECT n.*, u.user_name FROM notices n JOIN users u ON n.user_id = u.user_id';
    let countSql =
        'SELECT COUNT(*) as cnt FROM notices n JOIN users u ON n.user_id = u.user_id';
    let params = [];

    if (keyword) {
        let condition = '';
        if (searchType === 'title') condition = ' WHERE title LIKE ?';
        else if (searchType === 'content') condition = ' WHERE content LIKE ?';
        else if (searchType === 'both')
            condition = ' WHERE (title LIKE ? OR content LIKE ?)';
        else if (searchType === 'writer')
            condition = ' WHERE u.user_name LIKE ?';

        sql += condition;
        countSql += condition;

        params.push(`%${keyword}%`);
        if (searchType === 'both') params.push(`%${keyword}%`);
    }

    sql += ' ORDER BY notice_id DESC LIMIT ? OFFSET ?';
    const queryParams = [...params, limit, offset];

    db.query(countSql, params, (err, countResult) => {
        const totalPosts = countResult[0].cnt;
        const totalPages = Math.ceil(totalPosts / limit);
        db.query(sql, queryParams, (err, rows) => {
            res.render('notice/list', {
                notices: rows,
                page,
                totalPages,
                searchType,
                keyword,
            });
        });
    });
});

// 2. 상세 보기
router.get('/view/:id', isLogin, (req, res) => {
    const id = req.params.id;
    db.query(
        'UPDATE notices SET views = views + 1 WHERE notice_id = ?',
        [id],
        () => {
            db.query(
                'SELECT n.*, u.user_name, u.user_id FROM notices n JOIN users u ON n.user_id = u.user_id WHERE notice_id = ?',
                [id],
                (err, result) => {
                    res.render('notice/view', { post: result[0] });
                }
            );
        }
    );
});

// 3. 글쓰기 화면
router.get('/write', canWriteNotice, (req, res) => {
    res.render('notice/write');
});

// 4. 글쓰기 처리
router.post('/write', canWriteNotice, (req, res) => {
    const { title, content } = req.body;
    const userId = req.session.user.user_id;
    db.query(
        'INSERT INTO notices (user_id, title, content) VALUES (?, ?, ?)',
        [userId, title, content],
        (err) => {
            res.redirect('/notice');
        }
    );
});

// 5. 공지사항 수정 화면 (본인 또는 관리자)
router.get('/edit/:id', isLogin, (req, res) => {
    const noticeId = req.params.id;
    db.query(
        'SELECT * FROM notices WHERE notice_id = ?',
        [noticeId],
        (err, results) => {
            if (results.length === 0) return res.redirect('/notice');

            const post = results[0];
            const user = req.session.user;

            // 권한 체크: 작성자 본인 OR 관리자
            if (post.user_id === user.user_id || user.login_id === 'admin') {
                res.render('notice/edit', { post });
            } else {
                res.send(
                    '<script>alert("수정 권한이 없습니다."); history.back();</script>'
                );
            }
        }
    );
});

// 6. 공지사항 수정 처리
router.post('/edit/:id', isLogin, (req, res) => {
    const { title, content } = req.body;
    const noticeId = req.params.id;
    const user = req.session.user;

    // DB 확인 후 처리
    db.query(
        'SELECT user_id FROM notices WHERE notice_id = ?',
        [noticeId],
        (err, results) => {
            if (results.length > 0) {
                const post = results[0];
                if (
                    post.user_id === user.user_id ||
                    user.login_id === 'admin'
                ) {
                    db.query(
                        'UPDATE notices SET title = ?, content = ? WHERE notice_id = ?',
                        [title, content, noticeId],
                        () => {
                            res.redirect('/notice/view/' + noticeId);
                        }
                    );
                } else {
                    res.send(
                        '<script>alert("수정 권한이 없습니다."); history.back();</script>'
                    );
                }
            }
        }
    );
});

// 7. 공지사항 삭제 처리 (본인 또는 관리자)
router.get('/delete/:id', isLogin, (req, res) => {
    const noticeId = req.params.id;
    const user = req.session.user;

    db.query(
        'SELECT user_id FROM notices WHERE notice_id = ?',
        [noticeId],
        (err, results) => {
            if (results.length > 0) {
                const post = results[0];
                if (
                    post.user_id === user.user_id ||
                    user.login_id === 'admin'
                ) {
                    db.query(
                        'DELETE FROM notices WHERE notice_id = ?',
                        [noticeId],
                        () => {
                            res.redirect('/notice');
                        }
                    );
                } else {
                    res.send(
                        '<script>alert("삭제 권한이 없습니다."); history.back();</script>'
                    );
                }
            }
        }
    );
});

module.exports = router;
