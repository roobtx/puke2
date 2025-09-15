const mysql = require('mysql2/promise');
require('dotenv').config();

class Database {
    constructor() {
        this.pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
    }

    async query(sql, params = []) {
        try {
            const [results] = await this.pool.execute(sql, params);
            return results;
        } catch (error) {
            console.error('Database query error:', error);
            throw error;
        }
    }

    async findUserByOpenId(openId) {
        const sql = 'SELECT * FROM users WHERE wechat_openid = ?';
        const result = await this.query(sql, [openId]);
        return result[0] || null;
    }

    async createUser(userData) {
        const sql = `
            INSERT INTO users (wechat_openid, wechat_unionid, nickname, avatar_url, gender, city, province, country, language)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            userData.openid,
            userData.unionid,
            userData.nickname,
            userData.headimgurl,
            userData.sex,
            userData.city,
            userData.province,
            userData.country,
            userData.language
        ];
        const result = await this.query(sql, params);
        return result.insertId;
    }

    async updateUserLastLogin(userId) {
        const sql = 'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?';
        await this.query(sql, [userId]);
    }

    async createSession(userId, sessionToken, expiresAt) {
        const sql = 'INSERT INTO user_sessions (user_id, session_token, expires_at) VALUES (?, ?, ?)';
        await this.query(sql, [userId, sessionToken, expiresAt]);
    }

    async findSessionByToken(sessionToken) {
        const sql = `
            SELECT s.*, u.* FROM user_sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.session_token = ? AND s.expires_at > NOW()
        `;
        const result = await this.query(sql, [sessionToken]);
        return result[0] || null;
    }

    async deleteSession(sessionToken) {
        const sql = 'DELETE FROM user_sessions WHERE session_token = ?';
        await this.query(sql, [sessionToken]);
    }

    async createAuthState(stateCode, qrSceneStr, expiresAt) {
        const sql = 'INSERT INTO wechat_auth_state (state_code, qr_scene_str, expires_at) VALUES (?, ?, ?)';
        await this.query(sql, [stateCode, qrSceneStr, expiresAt]);
    }

    async findAuthState(stateCode) {
        const sql = 'SELECT * FROM wechat_auth_state WHERE state_code = ? AND expires_at > NOW() AND is_used = FALSE';
        const result = await this.query(sql, [stateCode]);
        return result[0] || null;
    }

    async markAuthStateUsed(stateCode) {
        const sql = 'UPDATE wechat_auth_state SET is_used = TRUE WHERE state_code = ?';
        await this.query(sql, [stateCode]);
    }
}

module.exports = new Database();