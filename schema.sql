CREATE DATABASE boardDB;
USE boardDB;

-- 1. 사용자 테이블 (users)
-- can_post_notice 컬럼: 공지사항 작성 권한 (0:없음, 1:있음)
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    login_id VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    user_name VARCHAR(50) NOT NULL,
    can_post_notice TINYINT(1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. 자유게시판 테이블 (boards)
-- ON DELETE CASCADE: 사용자가 탈퇴하면 작성한 글도 삭제됨
CREATE TABLE boards (
    board_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    views INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 3. 공지사항 테이블 (notices)
CREATE TABLE notices (
    notice_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    views INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 4.관리자 계정 생성
-- ID: admin / PW: 1234 / 공지권한: 있음(1)
INSERT INTO users (login_id, password, user_name, can_post_notice) 
VALUES ('admin', '1234', '관리자', 1);

-- 테스트용 일반 유저 생성
INSERT INTO users (login_id, password, user_name, can_post_notice) VALUES ('test1', '1234', '김철수', 0);
INSERT INTO users (login_id, password, user_name, can_post_notice) VALUES ('test2', '1234', '이영희', 0);