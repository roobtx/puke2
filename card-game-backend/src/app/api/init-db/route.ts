import { NextRequest, NextResponse } from 'next/server'
import { initDatabase, insertInitialData } from '@/lib/database'

export async function POST(request: NextRequest) {
  try {
    console.log('开始初始化数据库...')
    
    // 初始化数据库表结构
    await initDatabase()
    
    // 插入初始数据
    await insertInitialData()
    
    return NextResponse.json({
      success: true,
      message: '数据库初始化完成',
      data: {
        tables_created: true,
        initial_data_inserted: true
      }
    })
    
  } catch (error) {
    console.error('数据库初始化失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: '数据库初始化端点',
    usage: 'POST /api/init-db 来初始化数据库'
  })
}