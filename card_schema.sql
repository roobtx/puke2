CREATE TABLE tool_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        value INTEGER NOT NULL, -- 卡牌点数，王牌为0
        color TEXT NOT NULL CHECK(color IN ('red', 'blue', 'black')), -- 卡牌颜色
        is_king BOOLEAN DEFAULT 0, -- 是否为王牌
        image_path TEXT NOT NULL, -- 卡牌图片路径
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
CREATE TABLE sqlite_sequence(name,seq);
CREATE INDEX idx_tool_color_value ON tool_cards (color, value);
CREATE TABLE target_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        value INTEGER NOT NULL, -- 目标数值
        image_path TEXT NOT NULL, -- 卡牌图片路径
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
CREATE INDEX idx_target_value ON target_cards (value);
CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL, -- 用户名
        nickname TEXT, -- 昵称
        total_games INTEGER DEFAULT 0, -- 总游戏局数
        wins INTEGER DEFAULT 0, -- 胜利局数
        score INTEGER DEFAULT 0, -- 总积分
        level INTEGER DEFAULT 1, -- 等级
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
CREATE INDEX idx_user_score ON users (score DESC);
CREATE INDEX idx_user_username ON users (username);
CREATE TABLE game_rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_code TEXT UNIQUE NOT NULL, -- 房间代码
        game_mode TEXT NOT NULL CHECK(game_mode IN ('beginner', 'classic', 'expert')), -- 游戏模式
        max_players INTEGER DEFAULT 4, -- 最大玩家数
        current_players INTEGER DEFAULT 0, -- 当前玩家数
        status TEXT DEFAULT 'waiting' CHECK(status IN ('waiting', 'playing', 'finished')), -- 房间状态
        creator_id INTEGER, -- 创建者ID
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
CREATE INDEX idx_room_status ON game_rooms (status);
CREATE INDEX idx_room_code ON game_rooms (room_code);
CREATE TABLE room_players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        player_order INTEGER, -- 玩家顺序
        is_ready BOOLEAN DEFAULT 0, -- 是否准备
        current_score INTEGER DEFAULT 0, -- 当前得分
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(room_id, user_id)
      );
CREATE INDEX idx_room_player_order ON room_players (room_id, player_order);
CREATE TABLE game_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER NOT NULL,
        winner_id INTEGER, -- 获胜者ID
        game_mode TEXT NOT NULL CHECK(game_mode IN ('beginner', 'classic', 'expert')),
        total_rounds INTEGER DEFAULT 0, -- 总回合数
        duration_seconds INTEGER DEFAULT 0, -- 游戏时长(秒)
        game_data TEXT, -- 游戏详细数据 (JSON string)
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        finished_at DATETIME NULL
      );
CREATE INDEX idx_game_winner ON game_records (winner_id);
CREATE INDEX idx_game_finished_at ON game_records (finished_at DESC);
CREATE TABLE round_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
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
CREATE INDEX idx_round_game_round ON round_records (game_id, round_number);
