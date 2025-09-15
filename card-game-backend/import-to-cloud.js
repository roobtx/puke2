const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

async function importData() {
  console.log('📦 开始导入数据到云端数据库...');
  
  let connection;
  try {
    // 连接数据库
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true  // 允许执行多条SQL语句
    });
    
    console.log('✅ 连接云端数据库成功');
    
    // 读取MySQL导入文件
    const sqlFile = path.join(__dirname, '..', 'mysql_import.sql');
    const sqlContent = fs.readFileSync(sqlFile, 'utf-8');
    
    console.log('📄 读取SQL文件成功，长度:', sqlContent.length);
    
    // 分割SQL语句并执行
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 总共 ${statements.length} 条SQL语句`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      if (stmt.length > 0) {
        try {
          // 特殊处理一些语句
          if (stmt.toUpperCase().includes('SET NAMES') || 
              stmt.toUpperCase().includes('SET CHARACTER') || 
              stmt.toUpperCase().includes('SET FOREIGN_KEY_CHECKS') ||
              stmt.toUpperCase().includes('SET collation_connection')) {
            await connection.query(stmt + ';');
            console.log(`⚙️ 执行设置语句 ${i + 1}/${statements.length}`);
          } else if (stmt.toUpperCase().startsWith('DROP TABLE') || 
                     stmt.toUpperCase().startsWith('CREATE TABLE') || 
                     stmt.toUpperCase().startsWith('CREATE INDEX')) {
            await connection.query(stmt + ';');
            console.log(`🔨 执行结构语句 ${i + 1}/${statements.length}`);
          } else if (stmt.toUpperCase().startsWith('INSERT')) {
            await connection.query(stmt + ';');
            console.log(`➕ 插入数据 ${i + 1}/${statements.length}`);
          } else if (stmt.toUpperCase().startsWith('START TRANSACTION') || 
                     stmt.toUpperCase() === 'COMMIT') {
            await connection.query(stmt + ';');
            console.log(`📌 事务控制 ${i + 1}/${statements.length}`);
          } else {
            await connection.query(stmt + ';');
            console.log(`✅ 执行语句 ${i + 1}/${statements.length}`);
          }
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`❌ 语句 ${i + 1} 执行失败:`, error.message);
          console.log('   SQL:', stmt.substring(0, 100) + '...');
          // 继续执行其他语句
        }
      }
    }
    
    console.log(`\n📊 导入统计:`);
    console.log(`   ✅ 成功: ${successCount}`);
    console.log(`   ❌ 失败: ${errorCount}`);
    
    // 验证导入结果
    console.log('\n🔍 验证导入结果...');
    
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`📋 表数量: ${tables.length}`);
    
    // 检查各表记录数
    for (const table of tables) {
      const tableName = Object.values(table)[0];
      const [rows] = await connection.query(`SELECT COUNT(*) as count FROM ${tableName}`);
      console.log(`   - ${tableName}: ${rows[0].count} 条记录`);
    }
    
    console.log('\n✅ 数据导入完成！');
    
  } catch (error) {
    console.error('❌ 导入失败:', error.message);
    console.error(error.stack);
  } finally {
    if (connection) {
      await connection.end();
      console.log('📪 数据库连接已关闭');
    }
  }
}

importData();