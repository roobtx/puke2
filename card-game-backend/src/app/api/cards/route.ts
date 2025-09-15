import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import { ToolCard, TargetCard, ApiResponse } from '@/types/game'

// 获取所有卡牌数据
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // 'tool', 'target', 或者为空获取全部
    
    let toolCards: ToolCard[] = []
    let targetCards: TargetCard[] = []
    
    if (!type || type === 'tool') {
      toolCards = await executeQuery<ToolCard[]>(`
        SELECT id, value, color, is_king, image_path, 
               DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
        FROM tool_cards 
        ORDER BY 
          CASE color 
            WHEN 'red' THEN 1 
            WHEN 'blue' THEN 2 
            WHEN 'black' THEN 3 
          END,
          CASE WHEN is_king THEN 0 ELSE value END DESC
      `)
    }
    
    if (!type || type === 'target') {
      targetCards = await executeQuery<TargetCard[]>(`
        SELECT id, value, image_path,
               DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
        FROM target_cards 
        ORDER BY value
      `)
    }
    
    // 转换数据类型
    const processedToolCards = toolCards.map(card => ({
      ...card,
      is_king: Boolean(card.is_king)
    }))

    const response: ApiResponse = {
      success: true,
      data: {
        tool_cards: processedToolCards,
        target_cards: targetCards,
        counts: {
          tool_cards: processedToolCards.length,
          target_cards: targetCards.length,
          total: processedToolCards.length + targetCards.length
        }
      },
      message: `成功获取${type ? (type === 'tool' ? '工具' : '目标') : '所有'}卡牌数据`
    }
    
    return NextResponse.json(response)
    
  } catch (error) {
    console.error('获取卡牌数据失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取卡牌数据失败'
    } as ApiResponse, { status: 500 })
  }
}

// 随机获取卡牌
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tool_count = 4, target_count = 4 } = body
    
    // 确保参数是数字类型
    const toolCountInt = parseInt(String(tool_count))
    const targetCountInt = parseInt(String(target_count))
    
    // 随机获取工具牌
    const toolCards = await executeQuery<ToolCard[]>(`
      SELECT id, value, color, is_king, image_path,
             DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
      FROM tool_cards 
      ORDER BY RAND() 
      LIMIT ${toolCountInt}
    `)
    
    // 随机获取目标牌
    const targetCards = await executeQuery<TargetCard[]>(`
      SELECT id, value, image_path,
             DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created_at
      FROM target_cards 
      ORDER BY RAND() 
      LIMIT ${targetCountInt}
    `)
    
    // 转换数据类型
    const processedToolCards = toolCards.map(card => ({
      ...card,
      is_king: Boolean(card.is_king)
    }))

    return NextResponse.json({
      success: true,
      data: {
        tool_cards: processedToolCards,
        target_cards: targetCards
      },
      message: '随机卡牌获取成功'
    } as ApiResponse)
    
  } catch (error) {
    console.error('随机获取卡牌失败:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '随机获取卡牌失败'
    } as ApiResponse, { status: 500 })
  }
}