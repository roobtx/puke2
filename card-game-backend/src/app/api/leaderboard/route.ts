import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import { LeaderboardEntry, ApiResponse } from '@/types/game'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10')
    const sortBy = searchParams.get('sort') || 'score' // 'score', 'wins', 'win_rate'
    
    let orderBy = 'score DESC'
    
    switch (sortBy) {
      case 'wins':
        orderBy = 'wins DESC, score DESC'
        break
      case 'win_rate':
        orderBy = 'win_rate DESC, score DESC'
        break
      default:
        orderBy = 'score DESC, wins DESC'
    }
    
    const leaderboardData = await executeQuery<any[]>(`
      SELECT 
        id, username, nickname, total_games, wins, score, level,
        CASE 
          WHEN total_games > 0 
          THEN ROUND((wins * 100.0 / total_games), 1) 
          ELSE 0 
        END as win_rate,
        created_at,
        updated_at
      FROM users 
      WHERE total_games > 0
      ORDER BY ${orderBy}
      LIMIT ${limit}
    `)
    
    // 转换为排行榜格式
    const leaderboard: LeaderboardEntry[] = leaderboardData.map((user, index) => ({
      rank: index + 1,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        total_games: user.total_games,
        wins: user.wins,
        score: user.score,
        level: user.level,
        created_at: user.created_at,
        updated_at: user.updated_at
      },
      wins: user.wins,
      total_games: user.total_games,
      win_rate: user.win_rate,
      score: user.score
    }))
    
    return NextResponse.json({
      success: true,
      data: {
        leaderboard,
        sort_by: sortBy,
        total_entries: leaderboard.length
      },
      message: '排行榜获取成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('获取排行榜失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取排行榜失败'
    } as ApiResponse, { status: 500 })
  }
}

// 获取用户排名信息
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id } = body
    
    if (!user_id) {
      return NextResponse.json({
        success: false,
        error: '用户ID不能为空'
      } as ApiResponse, { status: 400 })
    }
    
    // 获取用户在各个排行榜中的排名
    const scoreRank = await executeQuery<any[]>(`
      SELECT COUNT(*) + 1 as rank
      FROM users 
      WHERE score > (SELECT score FROM users WHERE id = ?) 
        AND total_games > 0
    `, [user_id])
    
    const winsRank = await executeQuery<any[]>(`
      SELECT COUNT(*) + 1 as rank
      FROM users 
      WHERE wins > (SELECT wins FROM users WHERE id = ?) 
        AND total_games > 0
    `, [user_id])
    
    const winRateRank = await executeQuery<any[]>(`
      SELECT COUNT(*) + 1 as rank
      FROM users 
      WHERE (wins * 100.0 / total_games) > 
            (SELECT CASE 
               WHEN u.total_games > 0 
               THEN (u.wins * 100.0 / u.total_games) 
               ELSE 0 
             END 
             FROM users u WHERE u.id = ?)
        AND total_games > 0
    `, [user_id])
    
    // 获取总用户数（有游戏记录的）
    const totalUsers = await executeQuery<any[]>(`
      SELECT COUNT(*) as count 
      FROM users 
      WHERE total_games > 0
    `)
    
    return NextResponse.json({
      success: true,
      data: {
        score_rank: scoreRank[0].rank,
        wins_rank: winsRank[0].rank,
        win_rate_rank: winRateRank[0].rank,
        total_users: totalUsers[0].count
      },
      message: '用户排名获取成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('获取用户排名失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取用户排名失败'
    } as ApiResponse, { status: 500 })
  }
}