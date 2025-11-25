const mysql = require('mysql2');

const conn = mysql.createConnection({
    host: 'localhost',
    user: 'root', // 본인의 DB 계정
    password: 'rootroot', // 본인의 DB 비번
    database: 'boardDB',
});

conn.connect((err) => {
    if (err) throw err;
    console.log('MySQL Connected');
});

module.exports = conn;
