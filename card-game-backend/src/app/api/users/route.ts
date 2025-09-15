import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import { User, ApiResponse } from '@/types/game'

// 创建或获取用户
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { username, nickname } = body
    
    if (!username) {
      return NextResponse.json({
        success: false,
        error: '用户名不能为空'
      } as ApiResponse, { status: 400 })
    }
    
    // 检查用户是否已存在
    const existingUsers = await executeQuery<User[]>(`
      SELECT id, username, nickname, total_games, wins, score, level,
             created_at,
             updated_at
      FROM users 
      WHERE username = ?
    `, [username])
    
    if (existingUsers.length > 0) {
      // 用户已存在，返回用户信息
      return NextResponse.json({
        success: true,
        data: existingUsers[0],
        message: '用户已存在'
      } as ApiResponse)
    }
    
    // 创建新用户
    await executeQuery(`
      INSERT INTO users (username, nickname) 
      VALUES (?, ?)
    `, [username, nickname || username])
    
    // 获取新创建的用户信息
    const newUsers = await executeQuery<User[]>(`
      SELECT id, username, nickname, total_games, wins, score, level,
             created_at,
             updated_at
      FROM users 
      WHERE username = ?
    `, [username])
    
    return NextResponse.json({
      success: true,
      data: newUsers[0],
      message: '用户创建成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('用户操作失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '用户操作失败'
    } as ApiResponse, { status: 500 })
  }
}

// 获取用户信息
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const username = searchParams.get('username')
    const id = searchParams.get('id')
    
    if (!username && !id) {
      return NextResponse.json({
        success: false,
        error: '请提供用户名或用户ID'
      } as ApiResponse, { status: 400 })
    }
    
    let query = `
      SELECT id, username, nickname, total_games, wins, score, level,
             created_at,
             updated_at
      FROM users 
      WHERE ${username ? 'username = ?' : 'id = ?'}
    `
    
    const users = await executeQuery<User[]>(query, [username || id])
    
    if (users.length === 0) {
      return NextResponse.json({
        success: false,
        error: '用户不存在'
      } as ApiResponse, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: users[0],
      message: '用户信息获取成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('获取用户信息失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取用户信息失败'
    } as ApiResponse, { status: 500 })
  }
}

// 更新用户统计信息
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, total_games_increment = 0, wins_increment = 0, score_increment = 0 } = body
    
    if (!user_id) {
      return NextResponse.json({
        success: false,
        error: '用户ID不能为空'
      } as ApiResponse, { status: 400 })
    }
    
    // 更新用户统计信息
    await executeQuery(`
      UPDATE users 
      SET total_games = total_games + ?,
          wins = wins + ?,
          score = score + ?,
          level = (score / 500) + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [total_games_increment, wins_increment, score_increment, user_id])
    
    // 获取更新后的用户信息
    const users = await executeQuery<User[]>(`
      SELECT id, username, nickname, total_games, wins, score, level,
             created_at,
             updated_at
      FROM users 
      WHERE id = ?
    `, [user_id])
    
    return NextResponse.json({
      success: true,
      data: users[0],
      message: '用户信息更新成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('更新用户信息失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '更新用户信息失败'
    } as ApiResponse, { status: 500 })
  }
}