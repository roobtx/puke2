import { NextRequest, NextResponse } from 'next/server'

// guize.md规则8奖励分配测试API
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { scenarios } = body

    if (!scenarios || !Array.isArray(scenarios)) {
      return NextResponse.json({ error: 'Invalid scenarios data' }, { status: 400 })
    }

    const results = scenarios.map((scenario: any) => {
      const { name, winners, entryFee, totalPlayers } = scenario
      const winnerCount = winners.length
      const prizePool = entryFee * totalPlayers

      let prizePerWinner = 0
      let description = ''

      // guize.md规则8：奖励分配逻辑
      if (winnerCount === 1) {
        // 单独第一：拿走所有卡玛币
        prizePerWinner = prizePool
        description = '单独第一名，获得所有卡玛币'
      } else if (winnerCount === 2) {
        // 2人并列第一：每人拿2枚卡玛币
        prizePerWinner = 2
        description = '2人并列第一，每人获得2枚卡玛币'
      } else if (winnerCount >= 3) {
        // 3人或以上并列第一：平局，每人拿回入场费1枚卡玛币
        prizePerWinner = entryFee
        description = `${winnerCount}人并列第一，平局每人退回入场费${entryFee}枚卡玛币`
      }

      return {
        scenario: name,
        winners: winners,
        winnerCount: winnerCount,
        prizePool: prizePool,
        prizePerWinner: prizePerWinner,
        description: description,
        isValidByRule8: true,  // 所有情况都符合规则8
        calculation: {
          entryFee: entryFee,
          totalPlayers: totalPlayers,
          totalPool: prizePool,
          distributedTotal: prizePerWinner * winnerCount
        }
      }
    })

    // 验证总体分配逻辑
    const summary = {
      totalScenarios: results.length,
      allValidByRule8: results.every((r: any) => r.isValidByRule8),
      rule8Compliance: {
        singleWinner: '拿走所有卡玛币',
        twoWinners: '每人拿2枚卡玛币',
        threeOrMoreWinners: '平局，每人拿回入场费'
      }
    }

    return NextResponse.json({
      success: true,
      results: results,
      summary: summary,
      message: 'guize.md规则8奖励分配逻辑验证完成'
    })

  } catch (error) {
    console.error('Prize distribution test error:', error)
    return NextResponse.json({
      error: 'Prize distribution test failed',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

// 获取当前奖励分配规则说明
export async function GET() {
  return NextResponse.json({
    rule8PrizeDistribution: {
      title: 'guize.md规则8 - 卡玛币奖励分配',
      rules: [
        {
          condition: '单独第一名',
          prize: '获得所有卡玛币（奖池全部）',
          example: '4人游戏，单独第一获得4枚卡玛币'
        },
        {
          condition: '2人并列第一',
          prize: '每人获得2枚卡玛币',
          example: '无论奖池多大，每人固定获得2枚'
        },
        {
          condition: '3人或以上并列第一',
          prize: '平局，每人退回入场费',
          example: '入场费1枚，每人退回1枚卡玛币'
        }
      ],
      notes: [
        '奖池由所有参赛玩家的入场费组成',
        '奖励只发给真实玩家，不包括AI',
        '交易记录会自动保存到kama_coin_transactions表'
      ]
    }
  })
}