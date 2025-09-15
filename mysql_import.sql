-- MySQL数据库导入脚本
-- 生成自SQLite数据库
-- 编码: UTF-8

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET collation_connection = 'utf8mb4_unicode_ci';
SET FOREIGN_KEY_CHECKS=0;

-- 删除现有表（可选）
DROP TABLE IF EXISTS round_records;
DROP TABLE IF EXISTS game_records;
DROP TABLE IF EXISTS room_players;
DROP TABLE IF EXISTS game_rooms;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS target_cards;
DROP TABLE IF EXISTS tool_cards;


START TRANSACTION;
CREATE TABLE IF NOT EXISTS tool_cards (
        id INT PRIMARY KEY AUTO_INCREMENT,
        value INTEGER NOT NULL, -- 卡牌点数，王牌为0
        color TEXT NOT NULL CHECK(color IN ('red', 'blue', 'black')), -- 卡牌颜色
        is_king BOOLEAN DEFAULT FALSE, -- 是否为王牌
        image_path TEXT NOT NULL, -- 卡牌图片路径
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
INSERT INTO tool_cards VALUES(1,2,'red',FALSE,'h2.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(2,3,'red',FALSE,'h3.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(3,4,'red',FALSE,'h4.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(4,5,'red',FALSE,'h5.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(5,6,'red',FALSE,'h6.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(6,7,'red',FALSE,'h7.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(7,8,'red',FALSE,'h8.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(8,9,'red',FALSE,'h9.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(9,0,'red',TRUE,'hj.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(10,2,'blue',FALSE,'s2.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(11,3,'blue',FALSE,'s3.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(12,4,'blue',FALSE,'s4.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(13,5,'blue',FALSE,'s5.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(14,6,'blue',FALSE,'s6.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(15,7,'blue',FALSE,'s7.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(16,8,'blue',FALSE,'s8.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(17,9,'blue',FALSE,'s9.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(18,0,'blue',TRUE,'sj.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(19,2,'black',FALSE,'c2.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(20,3,'black',FALSE,'c3.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(21,4,'black',FALSE,'c4.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(22,5,'black',FALSE,'c5.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(23,6,'black',FALSE,'c6.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(24,7,'black',FALSE,'c7.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(25,8,'black',FALSE,'c8.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(26,9,'black',FALSE,'c9.png','2025-08-26 02:49:36');
INSERT INTO tool_cards VALUES(27,0,'black',TRUE,'cj.png','2025-08-26 02:49:36');
CREATE TABLE IF NOT EXISTS target_cards (
        id INT PRIMARY KEY AUTO_INCREMENT,
        value INTEGER NOT NULL, -- 目标数值
        image_path TEXT NOT NULL, -- 卡牌图片路径
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
INSERT INTO target_cards VALUES(1,10,'t10.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(2,12,'t12.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(3,14,'t14.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(4,15,'t15.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(5,16,'t16.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(6,18,'t18.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(7,20,'t20.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(8,21,'t21.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(9,24,'t24.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(10,25,'t25.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(11,27,'t27.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(12,28,'t28.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(13,30,'t30.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(14,32,'t32.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(15,35,'t35.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(16,36,'t36.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(17,40,'t40.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(18,42,'t42.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(19,45,'t45.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(20,48,'t48.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(21,49,'t49.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(22,54,'t54.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(23,56,'t56.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(24,63,'t63.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(25,64,'t64.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(26,72,'t72.png','2025-08-26 02:49:36');
INSERT INTO target_cards VALUES(27,81,'t81.png','2025-08-26 02:49:36');
CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username TEXT UNIQUE NOT NULL, -- 用户名
        nickname TEXT, -- 昵称
        total_games INTEGER DEFAULT 0, -- 总游戏局数
        wins INTEGER DEFAULT 0, -- 胜利局数
        score INTEGER DEFAULT 0, -- 总积分
        level INTEGER DEFAULT 1, -- 等级
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
INSERT INTO users VALUES(1,'testuser','Test User',0,0,0,1,'2025-08-26 02:49:50','2025-08-26 02:49:50');
INSERT INTO users VALUES(2,'Player1','Player1',0,0,0,1,'2025-08-26 02:56:35','2025-08-26 02:56:35');
CREATE TABLE IF NOT EXISTS game_rooms (
        id INT PRIMARY KEY AUTO_INCREMENT,
        room_code TEXT UNIQUE NOT NULL, -- 房间代码
        game_mode TEXT NOT NULL CHECK(game_mode IN ('beginner', 'classic', 'expert')), -- 游戏模式
        max_players INTEGER DEFAULT 4, -- 最大玩家数
        current_players INTEGER DEFAULT 0, -- 当前玩家数
        status TEXT DEFAULT 'waiting' CHECK(status IN ('waiting', 'playing', 'finished')), -- 房间状态
        creator_id INTEGER, -- 创建者ID
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
CREATE TABLE IF NOT EXISTS room_players (
        id INT PRIMARY KEY AUTO_INCREMENT,
        room_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        player_order INTEGER, -- 玩家顺序
        is_ready BOOLEAN DEFAULT FALSE, -- 是否准备
        current_score INTEGER DEFAULT 0, -- 当前得分
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(room_id, user_id)
      );
CREATE TABLE IF NOT EXISTS game_records (
        id INT PRIMARY KEY AUTO_INCREMENT,
        room_id INTEGER NOT NULL,
        winner_id INTEGER, -- 获胜者ID
        game_mode TEXT NOT NULL CHECK(game_mode IN ('beginner', 'classic', 'expert')),
        total_rounds INTEGER DEFAULT 0, -- 总回合数
        duration_seconds INTEGER DEFAULT 0, -- 游戏时长(秒)
        game_data TEXT, -- 游戏详细数据 (JSON string)
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        finished_at DATETIME NULL
      );
CREATE TABLE IF NOT EXISTS round_records (
        id INT PRIMARY KEY AUTO_INCREMENT,
        game_id INTEGER NOT NULL,
        round_number INTEGER NOT NULL, -- 回合数
        player_id INTEGER NOT NULL, -- 当前回合玩家
        tool_cards TEXT, -- 使用的工具牌 (JSON string)
        target_card_id INTEGER, -- 获得的目标牌
        calculation TEXT, -- 计算过程 (JSON string)
        is_correct BOOLEAN, -- 是否计算正确
        time_used INTEGER, -- 使用时间(秒)
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );




CREATE INDEX IF NOT EXISTS idx_tool_color_value ON tool_cards (color, value);
CREATE INDEX IF NOT EXISTS idx_target_value ON target_cards (value);
CREATE INDEX IF NOT EXISTS idx_user_score ON users (score DESC);
CREATE INDEX IF NOT EXISTS idx_user_username ON users (username);
CREATE INDEX IF NOT EXISTS idx_room_status ON game_rooms (status);
CREATE INDEX IF NOT EXISTS idx_room_code ON game_rooms (room_code);
CREATE INDEX IF NOT EXISTS idx_room_player_order ON room_players (room_id, player_order);
CREATE INDEX IF NOT EXISTS idx_game_winner ON game_records (winner_id);
CREATE INDEX IF NOT EXISTS idx_game_finished_at ON game_records (finished_at DESC);
CREATE INDEX IF NOT EXISTS idx_round_game_round ON round_records (game_id, round_number);
COMMIT;


SET FOREIGN_KEY_CHECKS=1;
