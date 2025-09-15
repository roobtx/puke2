import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import { GameRecord, ApiResponse } from '@/types/game'

// 保存游戏记录
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      room_id, 
      winner_id, 
      game_mode, 
      total_rounds, 
      duration_seconds, 
      game_data,
      players_data 
    } = body
    
    // 验证必填字段
    if (!game_mode || !total_rounds) {
      return NextResponse.json({
        success: false,
        error: '游戏模式和回合数不能为空'
      } as ApiResponse, { status: 400 })
    }
    
    // 插入游戏记录
    const result = await executeQuery<any>(`
      INSERT INTO game_records 
      (room_id, winner_id, game_mode, total_rounds, duration_seconds, game_data, finished_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [room_id, winner_id, game_mode, total_rounds, duration_seconds, JSON.stringify(game_data)])
    
    const gameId = result.lastInsertRowid
    
    // 更新玩家统计信息
    if (players_data && Array.isArray(players_data)) {
      for (const player of players_data) {
        const { user_id, score_increment, is_winner } = player
        
        if (user_id) {
          await executeQuery(`
            UPDATE users 
            SET total_games = total_games + 1,
                wins = wins + ?,
                score = score + ?,
                level = (score + ?) / 500 + 1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `, [is_winner ? 1 : 0, score_increment || 0, score_increment || 0, user_id])
        }
      }
    }
    
    // 获取保存的游戏记录
    const savedRecord = await executeQuery<GameRecord[]>(`
      SELECT id, room_id, winner_id, game_mode, total_rounds, 
             duration_seconds, game_data,
             started_at,
             finished_at
      FROM game_records
      WHERE id = ?
    `, [gameId])
    
    return NextResponse.json({
      success: true,
      data: {
        game_record: savedRecord[0],
        game_id: gameId
      },
      message: '游戏记录保存成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('保存游戏记录失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '保存游戏记录失败'
    } as ApiResponse, { status: 500 })
  }
}

// 获取游戏记录
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const gameId = searchParams.get('game_id')
    const userId = searchParams.get('user_id')
    const limit = parseInt(searchParams.get('limit') || '10')
    const gameMode = searchParams.get('game_mode')
    
    let query = `
      SELECT gr.id, gr.room_id, gr.winner_id, gr.game_mode, 
             gr.total_rounds, gr.duration_seconds, gr.game_data,
             gr.started_at,
             gr.finished_at,
             u.username as winner_username
      FROM game_records gr
      LEFT JOIN users u ON gr.winner_id = u.id
    `
    
    const params: any[] = []
    const conditions: string[] = []
    
    if (gameId) {
      conditions.push('gr.id = ?')
      params.push(gameId)
    }
    
    if (userId) {
      // 查找用户参与的游戏
      query += ` 
        INNER JOIN room_players rp ON gr.room_id = rp.room_id
      `
      conditions.push('rp.user_id = ?')
      params.push(userId)
    }
    
    if (gameMode) {
      conditions.push('gr.game_mode = ?')
      params.push(gameMode)
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ')
    }
    
    query += ' ORDER BY gr.finished_at DESC LIMIT ?'
    params.push(limit)
    
    const records = await executeQuery<any[]>(query, params)
    
    // 解析 game_data JSON
    const processedRecords = records.map(record => ({
      ...record,
      game_data: typeof record.game_data === 'string' 
        ? JSON.parse(record.game_data) 
        : record.game_data
    }))
    
    return NextResponse.json({
      success: true,
      data: {
        records: processedRecords,
        total: processedRecords.length
      },
      message: '游戏记录获取成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('获取游戏记录失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取游戏记录失败'
    } as ApiResponse, { status: 500 })
  }
}