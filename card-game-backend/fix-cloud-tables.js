const mysql = require('mysql2/promise');
require('dotenv').config({ path: '.env.local' });

async function fixTables() {
  console.log('🔧 修复云端数据库表结构...');
  
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    
    console.log('✅ 连接成功');
    
    // 创建users表
    console.log('📋 创建users表...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(100) UNIQUE NOT NULL,
        nickname VARCHAR(100),
        total_games INT DEFAULT 0,
        wins INT DEFAULT 0,
        score INT DEFAULT 0,
        level INT DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ users表创建成功');
    
    // 插入默认用户
    await connection.execute(`
      INSERT IGNORE INTO users (username, nickname, total_games, wins, score, level) 
      VALUES ('testuser', 'Test User', 0, 0, 0, 1), ('Player1', 'Player1', 0, 0, 0, 1)
    `);
    console.log('✅ 默认用户已插入');
    
    // 创建game_rooms表
    console.log('📋 创建game_rooms表...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS game_rooms (
        id INT PRIMARY KEY AUTO_INCREMENT,
        room_code VARCHAR(10) UNIQUE NOT NULL,
        status VARCHAR(20) DEFAULT 'waiting',
        game_mode VARCHAR(20) DEFAULT 'classic',
        room_level VARCHAR(20) DEFAULT 'lobby',
        entry_fee INT DEFAULT 0,
        max_players INT DEFAULT 4,
        current_players INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ game_rooms表创建成功');
    
    // 创建room_players表
    console.log('📋 确保room_players表存在...');
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS room_players (
        id INT PRIMARY KEY AUTO_INCREMENT,
        room_id INT NOT NULL,
        user_id BIGINT NOT NULL,
        player_order INT,
        is_ready BOOLEAN DEFAULT FALSE,
        is_bot BOOLEAN DEFAULT FALSE,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES game_rooms(id) ON DELETE CASCADE,
        UNIQUE KEY unique_room_user (room_id, user_id)
      )
    `);
    console.log('✅ room_players表已存在');
    
    // 创建索引（不使用IF NOT EXISTS）
    console.log('📋 创建索引...');
    const indexCommands = [
      'CREATE INDEX idx_user_score ON users (score DESC)',
      'CREATE INDEX idx_user_username ON users (username)',
      'CREATE INDEX idx_room_status ON game_rooms (status)',
      'CREATE INDEX idx_room_code ON game_rooms (room_code)',
      'CREATE INDEX idx_room_player_order ON room_players (room_id, player_order)'
    ];
    
    for (const cmd of indexCommands) {
      try {
        await connection.execute(cmd);
        console.log(`✅ 索引创建成功: ${cmd.split(' ON ')[1]}`);
      } catch (error) {
        if (error.code === 'ER_DUP_KEYNAME') {
          console.log(`⏭️ 索引已存在: ${cmd.split(' ON ')[1]}`);
        } else {
          console.log(`⚠️ 索引创建失败: ${error.message}`);
        }
      }
    }
    
    // 验证所有表
    console.log('\n📊 验证数据库结构:');
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(`📋 总表数: ${tables.length}`);
    
    for (const table of tables) {
      const tableName = Object.values(table)[0];
      const [rows] = await connection.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
      console.log(`   - ${tableName}: ${rows[0].count} 条记录`);
    }
    
    console.log('\n✅ 数据库修复完成！');
    
  } catch (error) {
    console.error('❌ 错误:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('📪 连接已关闭');
    }
  }
}

fixTables();