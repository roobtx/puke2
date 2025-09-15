const mysql = require('mysql2/promise');
require('dotenv').config({ path: '.env.local' });

async function testConnection() {
  console.log('🔌 测试云端数据库连接...');
  console.log('📍 主机:', process.env.DB_HOST);
  console.log('👤 用户:', process.env.DB_USER);
  console.log('📦 数据库:', process.env.DB_NAME);
  console.log('🔑 密码长度:', process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : 0);
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'coma.pw15.com',
      user: process.env.DB_USER || 'card',
      password: process.env.DB_PASSWORD || 'Start%^Pass@#FAs1234SPassEnd',
      database: process.env.DB_NAME || 'card'
    });
    
    console.log('✅ 连接成功！');
    
    // 测试查询
    const [rows] = await connection.execute('SELECT 1+1 as result');
    console.log('✅ 测试查询成功:', rows[0].result);
    
    // 查看现有表
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('📋 现有表数量:', tables.length);
    if (tables.length > 0) {
      console.log('📋 表列表:');
      tables.forEach(table => {
        const tableName = Object.values(table)[0];
        console.log(`   - ${tableName}`);
      });
    } else {
      console.log('⚠️ 数据库为空，需要导入数据');
    }
    
    await connection.end();
    console.log('✅ 连接已关闭');
    
  } catch (error) {
    console.error('❌ 连接失败:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 提示: 请检查数据库服务器是否可访问');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('💡 提示: 请检查用户名和密码是否正确');
    }
  }
}

testConnection();