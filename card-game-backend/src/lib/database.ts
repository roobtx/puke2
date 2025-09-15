import mysql from 'mysql2/promise'

// MySQL连接配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'card',
  password: process.env.DB_PASSWORD || 'card123',
  database: process.env.DB_NAME || 'card',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
}

// 创建MySQL连接池
const pool = mysql.createPool(dbConfig)

// 获取数据库连接
export function getDatabase() {
  return pool
}

// 执行查询（MySQL异步版本）
export async function executeQuery<T>(query: string, params?: any[]): Promise<T> {
  try {
    const connection = await pool.getConnection()
    try {
      const [rows] = await connection.execute(query, params || [])
      return rows as T
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('查询执行失败:', error)
    throw error
  }
}

// 初始化数据库表
export async function initDatabase() {
  try {
    const connection = await pool.getConnection()
    try {
      // 工具牌表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS tool_cards (
          id INT AUTO_INCREMENT PRIMARY KEY,
          value INT NOT NULL COMMENT '卡牌点数，王牌为0',
          color ENUM('red', 'blue', 'black') NOT NULL COMMENT '卡牌颜色',
          is_king BOOLEAN DEFAULT 0 COMMENT '是否为王牌',
          image_path VARCHAR(255) NOT NULL COMMENT '卡牌图片路径',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_tool_color_value ON tool_cards (color, value)`).catch(() => {})

      // 目标牌表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS target_cards (
          id INT AUTO_INCREMENT PRIMARY KEY,
          value INT NOT NULL COMMENT '目标数值',
          image_path VARCHAR(255) NOT NULL COMMENT '卡牌图片路径',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_target_value ON target_cards (value)`).catch(() => {})

      // 用户表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(100) UNIQUE NOT NULL COMMENT '用户名',
          nickname VARCHAR(100) COMMENT '昵称',
          total_games INT DEFAULT 0 COMMENT '总游戏局数',
          wins INT DEFAULT 0 COMMENT '胜利局数',
          score INT DEFAULT 0 COMMENT '总积分',
          level INT DEFAULT 1 COMMENT '等级',
          kama_coins INT DEFAULT 100 COMMENT '卡玛币余额',
          wechat_openid VARCHAR(64) UNIQUE NULL COMMENT '微信OpenID',
          wechat_unionid VARCHAR(64) NULL COMMENT '微信UnionID',
          avatar_url VARCHAR(255) NULL COMMENT '头像URL',
          gender TINYINT NULL COMMENT '性别(1男,2女,0未知)',
          city VARCHAR(100) NULL COMMENT '城市',
          province VARCHAR(100) NULL COMMENT '省份',
          country VARCHAR(100) NULL COMMENT '国家',
          language VARCHAR(20) NULL COMMENT '语言',
          last_login_at TIMESTAMP NULL COMMENT '最后登录时间',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
      
      // 添加卡玛币字段（如果不存在）- 使用标准SQL
      try {
        await connection.execute(`
          ALTER TABLE users 
          ADD COLUMN kama_coins INT DEFAULT 100 COMMENT '卡玛币余额'
        `)
        console.log('卡玛币字段添加成功')
      } catch (error: any) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log('卡玛币字段已存在')
        } else {
          console.log('添加卡玛币字段失败:', error.message)
        }
      }
      // 添加微信相关字段（如果不存在）
      const addUserColumn = async (sql: string, name: string) => {
        try {
          await connection.execute(sql)
          console.log(`${name} 字段添加成功`)
        } catch (error: any) {
          if (error.code === 'ER_DUP_FIELDNAME') {
            console.log(`${name} 字段已存在`)
          } else {
            console.log(`添加 ${name} 字段失败:`, error.message)
          }
        }
      }
      await addUserColumn(`ALTER TABLE users ADD COLUMN wechat_openid VARCHAR(64) UNIQUE NULL COMMENT '微信OpenID'`, 'wechat_openid')
      await addUserColumn(`ALTER TABLE users ADD COLUMN wechat_unionid VARCHAR(64) NULL COMMENT '微信UnionID'`, 'wechat_unionid')
      await addUserColumn(`ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255) NULL COMMENT '头像URL'`, 'avatar_url')
      await addUserColumn(`ALTER TABLE users ADD COLUMN gender TINYINT NULL COMMENT '性别'`, 'gender')
      await addUserColumn(`ALTER TABLE users ADD COLUMN city VARCHAR(100) NULL COMMENT '城市'`, 'city')
      await addUserColumn(`ALTER TABLE users ADD COLUMN province VARCHAR(100) NULL COMMENT '省份'`, 'province')
      await addUserColumn(`ALTER TABLE users ADD COLUMN country VARCHAR(100) NULL COMMENT '国家'`, 'country')
      await addUserColumn(`ALTER TABLE users ADD COLUMN language VARCHAR(20) NULL COMMENT '语言'`, 'language')
      await addUserColumn(`ALTER TABLE users ADD COLUMN last_login_at TIMESTAMP NULL COMMENT '最后登录时间'`, 'last_login_at')
      await connection.execute(`CREATE INDEX idx_user_score ON users (score DESC)`).catch(() => {})
      await connection.execute(`CREATE INDEX idx_user_username ON users (username)`).catch(() => {})
      await connection.execute(`CREATE INDEX idx_user_wechat_openid ON users (wechat_openid)`).catch(() => {})

      // 游戏房间表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS game_rooms (
          id INT AUTO_INCREMENT PRIMARY KEY,
          room_code VARCHAR(20) UNIQUE NOT NULL COMMENT '房间代码',
          game_mode ENUM('beginner', 'classic', 'expert') NOT NULL COMMENT '游戏模式',
          max_players INT DEFAULT 4 COMMENT '最大玩家数',
          current_players INT DEFAULT 0 COMMENT '当前玩家数',
          status ENUM('waiting', 'playing', 'finished') DEFAULT 'waiting' COMMENT '房间状态',
          creator_id INT COMMENT '创建者ID',
          grade_id VARCHAR(50) DEFAULT 'lobby' COMMENT '房间等级',
          entry_fee INT DEFAULT 0 COMMENT '入场费',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
      
      // 添加房间等级字段
      try {
        await connection.execute(`
          ALTER TABLE game_rooms 
          ADD COLUMN grade_id VARCHAR(50) DEFAULT 'lobby' COMMENT '房间等级'
        `)
        console.log('房间等级字段添加成功')
      } catch (error: any) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log('房间等级字段已存在')
        } else {
          console.log('添加房间等级字段失败:', error.message)
        }
      }
      
      // 添加入场费字段
      try {
        await connection.execute(`
          ALTER TABLE game_rooms 
          ADD COLUMN entry_fee INT DEFAULT 0 COMMENT '入场费'
        `)
        console.log('入场费字段添加成功')
      } catch (error: any) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log('入场费字段已存在')
        } else {
          console.log('添加入场费字段失败:', error.message)
        }
      }
      
      // 🔧 修复数据库ID范围问题：将ID字段从INT改为BIGINT支持时间戳等大整数
      try {
        await connection.execute(`
          ALTER TABLE round_records 
          MODIFY COLUMN game_id BIGINT NOT NULL COMMENT '游戏ID，支持时间戳等大整数',
          MODIFY COLUMN player_id BIGINT NOT NULL COMMENT '当前回合玩家，支持时间戳等大整数'
        `)
        console.log('round_records ID字段类型修改为BIGINT成功')
      } catch (error: any) {
        console.log('修改round_records ID字段类型:', error.message)
      }
      
      try {
        await connection.execute(`
          ALTER TABLE kama_coin_transactions 
          MODIFY COLUMN user_id BIGINT NOT NULL COMMENT '用户ID，支持时间戳等大整数',
          MODIFY COLUMN game_id BIGINT COMMENT '关联的游戏ID，支持时间戳等大整数'
        `)
        console.log('kama_coin_transactions ID字段类型修改为BIGINT成功')
      } catch (error: any) {
        console.log('修改kama_coin_transactions ID字段类型:', error.message)
      }
      
      try {
        await connection.execute(`
          ALTER TABLE room_players 
          MODIFY COLUMN user_id BIGINT NOT NULL COMMENT '用户ID，支持时间戳等大整数'
        `)
        console.log('room_players user_id字段类型修改为BIGINT成功')
      } catch (error: any) {
        console.log('修改room_players user_id字段类型:', error.message)
      }
      
      try {
        await connection.execute(`
          ALTER TABLE game_records 
          MODIFY COLUMN winner_id BIGINT COMMENT '获胜者ID，支持时间戳等大整数'
        `)
        console.log('game_records winner_id字段类型修改为BIGINT成功')
      } catch (error: any) {
        console.log('修改game_records winner_id字段类型:', error.message)
      }
      await connection.execute(`CREATE INDEX idx_room_status ON game_rooms (status)`).catch(() => {})
      await connection.execute(`CREATE INDEX idx_room_code ON game_rooms (room_code)`).catch(() => {})

      // 房间玩家表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS room_players (
          id INT AUTO_INCREMENT PRIMARY KEY,
          room_id INT NOT NULL,
          user_id BIGINT NOT NULL COMMENT '用户ID，支持时间戳等大整数',
          player_order INT COMMENT '玩家顺序',
          is_ready BOOLEAN DEFAULT 0 COMMENT '是否准备',
          current_score INT DEFAULT 0 COMMENT '当前得分',
          joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_room_user (room_id, user_id)
        )
      `)
      await connection.execute(`CREATE INDEX idx_room_player_order ON room_players (room_id, player_order)`).catch(() => {})

      // 游戏记录表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS game_records (
          id INT AUTO_INCREMENT PRIMARY KEY,
          room_id INT NOT NULL,
          winner_id BIGINT COMMENT '获胜者ID，支持时间戳等大整数',
          game_mode ENUM('beginner', 'classic', 'expert') NOT NULL,
          total_rounds INT DEFAULT 0 COMMENT '总回合数',
          duration_seconds INT DEFAULT 0 COMMENT '游戏时长(秒)',
          game_data TEXT COMMENT '游戏详细数据 (JSON string)',
          started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          finished_at TIMESTAMP NULL
        )
      `)
      await connection.execute(`CREATE INDEX idx_game_winner ON game_records (winner_id)`).catch(() => {})
      await connection.execute(`CREATE INDEX idx_game_finished_at ON game_records (finished_at DESC)`).catch(() => {})

      // 回合记录表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS round_records (
          id INT AUTO_INCREMENT PRIMARY KEY,
          game_id BIGINT NOT NULL COMMENT '游戏ID，支持时间戳等大整数',
          round_number INT NOT NULL COMMENT '回合数',
          player_id BIGINT NOT NULL COMMENT '当前回合玩家，支持时间戳等大整数',
          tool_cards TEXT COMMENT '使用的工具牌 (JSON string)',
          target_card_id INT COMMENT '获得的目标牌',
          calculation TEXT COMMENT '计算过程 (JSON string)',
          is_correct BOOLEAN COMMENT '是否计算正确',
          time_used INT COMMENT '使用时间(秒)',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_round_game_round ON round_records (game_id, round_number)`).catch(() => {})

      // 游戏设置表 - 支持不同级别场的配置
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS settings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          room_level VARCHAR(50) NOT NULL UNIQUE COMMENT '房间级别(lobby,grade1-6)',
          entry_fee INT NOT NULL DEFAULT 1 COMMENT '入场费(卡玛币)',
          timeout_seconds INT NOT NULL DEFAULT 30 COMMENT '超时时间(秒)',
          max_skip_rounds INT NOT NULL DEFAULT 12 COMMENT '连续跳过轮次上限(默认3圈=12轮)',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_settings_level ON settings (room_level)`).catch(() => {})

      // 🪙 guize.md规则8：卡玛币交易记录表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS kama_coin_transactions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id BIGINT NOT NULL COMMENT '用户ID，支持时间戳等大整数',
          game_id BIGINT COMMENT '关联的游戏ID，支持时间戳等大整数',
          transaction_type ENUM('entry_fee', 'prize_win', 'refund') NOT NULL COMMENT '交易类型',
          amount INT NOT NULL COMMENT '金额变化（正数为收入，负数为支出）',
          balance_before INT NOT NULL COMMENT '交易前余额',
          balance_after INT NOT NULL COMMENT '交易后余额',
          description VARCHAR(255) COMMENT '交易描述',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_kama_user_time ON kama_coin_transactions (user_id, created_at DESC)`).catch(() => {})

      // 微信登录 - 授权状态表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS wechat_auth_state (
          id INT AUTO_INCREMENT PRIMARY KEY,
          state_code VARCHAR(64) UNIQUE NOT NULL COMMENT '登录state码',
          qr_scene_str VARCHAR(128) COMMENT '二维码场景值',
          is_used BOOLEAN DEFAULT 0 COMMENT '是否已使用',
          result_session_token VARCHAR(64) NULL COMMENT '登录完成返回的会话token',
          expires_at TIMESTAMP NOT NULL COMMENT '过期时间',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await connection.execute(`CREATE INDEX idx_wechat_state_expires ON wechat_auth_state (state_code, expires_at)`).catch(() => {})

      // 用户会话表
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          session_token VARCHAR(64) UNIQUE NOT NULL,
          expires_at TIMESTAMP NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_user_session_user (user_id),
          INDEX idx_user_session_expires (expires_at)
        )
      `)

      console.log('数据库表初始化完成')
      
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('数据库初始化失败:', error)
    throw error
  }
}

// 插入初始数据
export async function insertInitialData() {
  try {
    const connection = await pool.getConnection()
    try {
      // 检查是否已有数据
      const [toolRows] = await connection.execute('SELECT COUNT(*) as count FROM tool_cards')
      const [targetRows] = await connection.execute('SELECT COUNT(*) as count FROM target_cards')
      const [settingsRows] = await connection.execute('SELECT COUNT(*) as count FROM settings')
      
      const toolCount = (toolRows as any[])[0].count
      const targetCount = (targetRows as any[])[0].count
      const settingsCount = (settingsRows as any[])[0].count
      
      // 插入settings表默认数据（如果不存在）
      if (settingsCount === 0) {
        console.log('初始化游戏设置数据...')
        const settingsData = [
          { room_level: 'lobby', entry_fee: 1, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade1', entry_fee: 1, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade2', entry_fee: 2, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade3', entry_fee: 3, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade4', entry_fee: 4, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade5', entry_fee: 5, timeout_seconds: 25, max_skip_rounds: 12 },
          { room_level: 'grade6', entry_fee: 6, timeout_seconds: 25, max_skip_rounds: 12 }
        ]
        
        for (const setting of settingsData) {
          await connection.execute(
            'INSERT INTO settings (room_level, entry_fee, timeout_seconds, max_skip_rounds) VALUES (?, ?, ?, ?)',
            [setting.room_level, setting.entry_fee, setting.timeout_seconds, setting.max_skip_rounds]
          )
        }
        console.log('游戏设置数据初始化完成')
      }
      
      if (toolCount > 0 || targetCount > 0) {
        console.log('卡牌数据已存在，跳过初始化')
        return
      }

      // 插入工具牌数据 (27张)
      const toolCardData = [
        // 红心牌 (h = hearts)
        { value: 2, color: 'red', is_king: 0, image_path: 'h2.png' },
        { value: 3, color: 'red', is_king: 0, image_path: 'h3.png' },
        { value: 4, color: 'red', is_king: 0, image_path: 'h4.png' },
        { value: 5, color: 'red', is_king: 0, image_path: 'h5.png' },
        { value: 6, color: 'red', is_king: 0, image_path: 'h6.png' },
        { value: 7, color: 'red', is_king: 0, image_path: 'h7.png' },
        { value: 8, color: 'red', is_king: 0, image_path: 'h8.png' },
        { value: 9, color: 'red', is_king: 0, image_path: 'h9.png' },
        { value: 0, color: 'red', is_king: 1, image_path: 'hj.png' },
        // 黑桃牌 (s = spades)
        { value: 2, color: 'blue', is_king: 0, image_path: 's2.png' },
        { value: 3, color: 'blue', is_king: 0, image_path: 's3.png' },
        { value: 4, color: 'blue', is_king: 0, image_path: 's4.png' },
        { value: 5, color: 'blue', is_king: 0, image_path: 's5.png' },
        { value: 6, color: 'blue', is_king: 0, image_path: 's6.png' },
        { value: 7, color: 'blue', is_king: 0, image_path: 's7.png' },
        { value: 8, color: 'blue', is_king: 0, image_path: 's8.png' },
        { value: 9, color: 'blue', is_king: 0, image_path: 's9.png' },
        { value: 0, color: 'blue', is_king: 1, image_path: 'sj.png' },
        // 梅花牌 (c = clubs)
        { value: 2, color: 'black', is_king: 0, image_path: 'c2.png' },
        { value: 3, color: 'black', is_king: 0, image_path: 'c3.png' },
        { value: 4, color: 'black', is_king: 0, image_path: 'c4.png' },
        { value: 5, color: 'black', is_king: 0, image_path: 'c5.png' },
        { value: 6, color: 'black', is_king: 0, image_path: 'c6.png' },
        { value: 7, color: 'black', is_king: 0, image_path: 'c7.png' },
        { value: 8, color: 'black', is_king: 0, image_path: 'c8.png' },
        { value: 9, color: 'black', is_king: 0, image_path: 'c9.png' },
        { value: 0, color: 'black', is_king: 1, image_path: 'cj.png' }
      ]
      
      // 插入工具牌数据
      const insertToolCardQuery = `
        INSERT INTO tool_cards (value, color, is_king, image_path) 
        VALUES (?, ?, ?, ?)
      `
      
      for (const card of toolCardData) {
        await connection.execute(insertToolCardQuery, [card.value, card.color, card.is_king, card.image_path])
      }

      // 插入目标牌数据 (根据实际存在的图片文件)
      const targetImageMap: { [key: number]: string } = {
        10: 't10.png',
        12: 't12.png',
        14: 't14.png',
        15: 't15.png',
        16: 't16.png',
        18: 't18.png',
        20: 't20.png',
        21: 't21.png',
        24: 't24.png',
        25: 't25.png',
        27: 't27.png',
        28: 't28.png',
        30: 't30.png',
        32: 't32.png',
        35: 't35.png',
        36: 't36.png',
        40: 't40.png',
        42: 't42.png',
        45: 't45.png',
        48: 't48.png',
        49: 't49.png',
        54: 't54.png',
        56: 't56.png',
        63: 't63.png',
        64: 't64.png',
        72: 't72.png',
        81: 't81.png'
      }
      
      // 插入目标牌数据
      const insertTargetCardQuery = `
        INSERT INTO target_cards (value, image_path) 
        VALUES (?, ?)
      `
      
      for (const [value, imagePath] of Object.entries(targetImageMap)) {
        await connection.execute(insertTargetCardQuery, [parseInt(value), imagePath])
      }

      console.log('初始数据插入完成')
      
    } finally {
      connection.release()
    }
  } catch (error) {
    console.error('初始数据插入失败:', error)
    throw error
  }
}

export default pool
