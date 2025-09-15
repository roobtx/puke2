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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roomLevel = searchParams.get('room_level')
    
    const connection = await pool.getConnection()
    
    try {
      if (roomLevel) {
        // 获取特定房间级别的设置
        const [rows] = await connection.execute(
          'SELECT * FROM settings WHERE room_level = ?',
          [roomLevel]
        )
        
        const settings = (rows as any[])[0]
        if (!settings) {
          return NextResponse.json({
            success: false,
            error: `未找到房间级别 ${roomLevel} 的配置`
          }, { status: 404 })
        }
        
        return NextResponse.json({
          success: true,
          data: settings
        })
      } else {
        // 获取所有房间级别的设置
        const [rows] = await connection.execute(
          'SELECT * FROM settings ORDER BY room_level'
        )
        
        return NextResponse.json({
          success: true,
          data: rows
        })
      }
    } finally {
      connection.release()
    }
    
  } catch (error) {
    console.error('获取游戏设置失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}