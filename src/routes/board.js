const router = require('express').Router();
const db = require('../db');

// 미들웨어: 로그인 체크
const isLogin = (req, res, next) => {
    if (!req.session.user) return res.redirect('/');
    next();
};

// 목록 (검색 + 페이징)
router.get('/', isLogin, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const searchType = req.query.searchType || 'title';
    const keyword = req.query.keyword || '';
    const limit = 10;
    const offset = (page - 1) * limit;

    let sql =
        'SELECT b.*, u.user_name FROM boards b JOIN users u ON b.user_id = u.user_id';
    let countSql =
        'SELECT COUNT(*) as cnt FROM boards b JOIN users u ON b.user_id = u.user_id';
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

    sql += ' ORDER BY board_id DESC LIMIT ? OFFSET ?';
    // 페이징용 파라미터 추가 (얕은 복사로 keyword 파라미터 유지)
    const queryParams = [...params, limit, offset];

    db.query(countSql, params, (err, countResult) => {
        const totalPosts = countResult[0].cnt;
        const totalPages = Math.ceil(totalPosts / limit);

        db.query(sql, queryParams, (err, rows) => {
            res.render('board/list', {
                posts: rows,
                page,
                totalPages,
                searchType,
                keyword,
            });
        });
    });
});

// 상세 보기 (조회수 증가)
router.get('/view/:id', isLogin, (req, res) => {
    const id = req.params.id;
    db.query(
        'UPDATE boards SET views = views + 1 WHERE board_id = ?',
        [id],
        () => {
            db.query(
                'SELECT b.*, u.user_name, u.login_id FROM boards b JOIN users u ON b.user_id = u.user_id WHERE board_id = ?',
                [id],
                (err, result) => {
                    res.render('board/view', { post: result[0] });
                }
            );
        }
    );
});

// 글쓰기 화면
router.get('/write', isLogin, (req, res) => res.render('board/write'));

// 글쓰기 처리
router.post('/write', isLogin, (req, res) => {
    const { title, content } = req.body;
    db.query(
        'INSERT INTO boards (user_id, title, content) VALUES (?, ?, ?)',
        [req.session.user.user_id, title, content],
        () => {
            res.redirect('/board');
        }
    );
});

// 수정/삭제 (본인 또는 Admin 확인)
// ... (상세 구현은 비슷함. 아래 로직 참조)
// 본인 확인: if (post.user_id === req.session.user.user_id || req.session.user.login_id === 'admin')

// 삭제 처리 예시
router.get('/delete/:id', isLogin, (req, res) => {
    const boardId = req.params.id;
    const user = req.session.user;

    // 게시물 작성자 확인
    db.query(
        'SELECT user_id FROM boards WHERE board_id = ?',
        [boardId],
        (err, results) => {
            if (results.length > 0) {
                // 본인이거나 관리자(admin)이면 삭제 허용
                if (
                    results[0].user_id === user.user_id ||
                    user.login_id === 'admin'
                ) {
                    db.query(
                        'DELETE FROM boards WHERE board_id = ?',
                        [boardId],
                        () => {
                            res.redirect('/board');
                        }
                    );
                } else {
                    res.send(
                        '<script>alert("권한이 없습니다.");history.back();</script>'
                    );
                }
            }
        }
    );
});
// 수정 화면 (본인 또는 관리자 확인)
router.get('/edit/:id', isLogin, (req, res) => {
    const boardId = req.params.id;
    db.query(
        'SELECT * FROM boards WHERE board_id = ?',
        [boardId],
        (err, results) => {
            if (results.length === 0) return res.redirect('/board');

            const post = results[0];
            // 권한 체크: 본인 or 관리자
            if (
                post.user_id === req.session.user.user_id ||
                req.session.user.login_id === 'admin'
            ) {
                res.render('board/edit', { post });
            } else {
                res.send(
                    '<script>alert("권한이 없습니다."); history.back();</script>'
                );
            }
        }
    );
});

// 수정 처리
router.post('/edit/:id', isLogin, (req, res) => {
    const { title, content } = req.body;
    const boardId = req.params.id;
    const user = req.session.user;

    // 다시 한번 DB 조회하여 권한 체크 (보안 강화)
    db.query(
        'SELECT user_id FROM boards WHERE board_id = ?',
        [boardId],
        (err, results) => {
            if (results.length > 0) {
                if (
                    results[0].user_id === user.user_id ||
                    user.login_id === 'admin'
                ) {
                    db.query(
                        'UPDATE boards SET title = ?, content = ? WHERE board_id = ?',
                        [title, content, boardId],
                        () => {
                            res.redirect('/board/view/' + boardId);
                        }
                    );
                } else {
                    res.send(
                        '<script>alert("권한이 없습니다."); history.back();</script>'
                    );
                }
            }
        }
    );
});

module.exports = router;
