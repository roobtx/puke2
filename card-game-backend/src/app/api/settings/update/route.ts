import { NextRequest, NextResponse } from 'next/server'
import mysql from 'mysql2/promise'

// 数据库连接配置
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost', 
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'card',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
  multipleStatements: false
})

export async function POST(request: NextRequest) {
  try {
    const connection = await pool.getConnection()
    
    try {
      // 更新所有级别的timeout_seconds为25秒
      await connection.execute(
        'UPDATE settings SET timeout_seconds = 25'
      )
      
      // 验证更新结果
      const [rows] = await connection.execute(
        'SELECT * FROM settings ORDER BY room_level'
      )
      
      return NextResponse.json({
        success: true,
        message: 'Settings已更新为25秒超时',
        data: rows
      })
    } finally {
      connection.release()
    }
    
  } catch (error) {
    console.error('更新设置失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}