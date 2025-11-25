const router = require('express').Router();
const db = require('../db');

// 관리자 체크 미들웨어
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.login_id === 'admin') {
        next();
    } else {
        res.send(
            '<script>alert("관리자만 접근 가능합니다."); location.href="/";</script>'
        );
    }
};

// 1. 대시보드 (회원 목록)
router.get('/', isAdmin, (req, res) => {
    db.query('SELECT * FROM users', (err, users) => {
        res.render('admin/dashboard', { users });
    });
});

// 2. [추가] 특정 회원의 작성글 관리 페이지
router.get('/userPosts/:id', isAdmin, (req, res) => {
    const targetUserId = req.params.id;

    // 회원 정보 조회
    db.query(
        'SELECT * FROM users WHERE user_id = ?',
        [targetUserId],
        (err, users) => {
            if (users.length === 0) return res.redirect('/admin');
            const targetUser = users[0];

            // 해당 회원의 자유게시판 글 조회
            db.query(
                'SELECT * FROM boards WHERE user_id = ? ORDER BY board_id DESC',
                [targetUserId],
                (err, userBoards) => {
                    // 해당 회원의 공지사항 글 조회
                    db.query(
                        'SELECT * FROM notices WHERE user_id = ? ORDER BY notice_id DESC',
                        [targetUserId],
                        (err, userNotices) => {
                            res.render('admin/user_posts', {
                                targetUser,
                                userBoards,
                                userNotices,
                            });
                        }
                    );
                }
            );
        }
    );
});

// 3. 사용자 강제 탈퇴
router.get('/deleteUser/:id', isAdmin, (req, res) => {
    db.query('DELETE FROM users WHERE user_id = ?', [req.params.id], () => {
        res.redirect('/admin');
    });
});

// 4. 공지사항 작성 권한 토글
router.get('/toggleAuth/:id', isAdmin, (req, res) => {
    const userId = req.params.id;

    db.query(
        'SELECT can_post_notice FROM users WHERE user_id = ?',
        [userId],
        (err, result) => {
            if (err) console.log(err);

            const currentStatus = result[0].can_post_notice;
            const newStatus = currentStatus === 1 ? 0 : 1;

            db.query(
                'UPDATE users SET can_post_notice = ? WHERE user_id = ?',
                [newStatus, userId],
                () => {
                    res.redirect('/admin');
                }
            );
        }
    );
});

module.exports = router;
