-- WeChat User Authentication Database Schema

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    wechat_openid VARCHAR(255) UNIQUE NOT NULL,
    wechat_unionid VARCHAR(255),
    nickname VARCHAR(255),
    avatar_url TEXT,
    gender INT DEFAULT 0,
    city VARCHAR(100),
    province VARCHAR(100),
    country VARCHAR(100),
    language VARCHAR(50) DEFAULT 'zh_CN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wechat_auth_state (
    id INT AUTO_INCREMENT PRIMARY KEY,
    state_code VARCHAR(255) UNIQUE NOT NULL,
    qr_scene_str VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    is_used BOOLEAN DEFAULT FALSE
);

-- Indexes for better performance
CREATE INDEX idx_users_openid ON users(wechat_openid);
CREATE INDEX idx_users_unionid ON users(wechat_unionid);
CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_auth_state_code ON wechat_auth_state(state_code);