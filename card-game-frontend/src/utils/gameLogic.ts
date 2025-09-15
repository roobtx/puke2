import { ToolCard, TargetCard, GameMode, Calculation, ExpressionResult } from '@/types/game'

// 游戏配置
export const GAME_CONFIG = {
  beginner: {
    min_tool_cards: 2,
    max_tool_cards: 2,
    operation_types: ['×'],
    time_limit: undefined,
    description: '使用乘法口诀表计算'
  },
  classic: {
    min_tool_cards: 2,
    max_tool_cards: 3,
    operation_types: ['+', '-', '×', '÷'],
    time_limit: undefined,
    description: '使用2-3张牌进行四则运算和括号计算'
  },
  expert: {
    min_tool_cards: 2,
    max_tool_cards: 3,
    operation_types: ['+', '-', '×', '÷'],
    time_limit: 5, // 5秒限时
    penalty_enabled: true,
    description: '抢答模式，使用2-3张牌，计算错误需要退牌'
  }
}

// 获取卡牌实际数值（王牌可以变化）
export function getCardValue(card: ToolCard, desiredValue?: number): number {
  if (card.is_king && desiredValue !== undefined && desiredValue >= 2 && desiredValue <= 9) {
    return desiredValue
  }
  return card.is_king ? 0 : card.value
}

// 检查卡牌优先级（用于确定出牌顺序）
export function getCardPriority(card: ToolCard): number {
  // 颜色优先级：红 > 蓝 > 黑
  const colorPriority = { red: 3, blue: 2, black: 1 }
  // 点数优先级：王牌最大，然后按点数
  const valuePriority = card.is_king ? 10 : card.value
  
  return colorPriority[card.color] * 100 + valuePriority
}

// 对玩家手牌进行排序（按优先级从高到低）
export function sortCardsByPriority(cards: ToolCard[]): ToolCard[] {
  return [...cards].sort((a, b) => getCardPriority(b) - getCardPriority(a))
}

// 数学表达式求值
export function evaluateExpression(expression: string, cardValues: number[]): ExpressionResult {
  try {
    // 移除空格
    const cleanExpression = expression.replace(/\s/g, '')
    
    // 替换乘号和除号为JavaScript可识别的符号
    const jsExpression = cleanExpression.replace(/×/g, '*').replace(/÷/g, '/')
    
    // 检查表达式中使用的数字
    const usedNumbers: number[] = []
    const numberMatches = jsExpression.match(/\d+/g)
    
    if (numberMatches) {
      for (const numStr of numberMatches) {
        const num = parseInt(numStr)
        usedNumbers.push(num)
      }
    }
    
    // 验证使用的数字是否都在提供的卡牌数值中
    const availableNumbers = [...cardValues]
    for (const usedNum of usedNumbers) {
      const index = availableNumbers.indexOf(usedNum)
      if (index === -1) {
        return {
          isValid: false,
          error: `数字 ${usedNum} 不在可用卡牌中`,
          usedNumbers
        }
      }
      availableNumbers.splice(index, 1) // 移除已使用的数字
    }
    
    // 计算结果
    const result = Function(`"use strict"; return (${jsExpression})`)()
    
    // 检查结果是否为整数
    if (!Number.isInteger(result) || result <= 0) {
      return {
        isValid: false,
        error: '计算结果必须为正整数',
        usedNumbers
      }
    }
    
    return {
      isValid: true,
      result,
      usedNumbers
    }
    
  } catch (error) {
    return {
      isValid: false,
      error: '表达式格式错误',
      usedNumbers: []
    }
  }
}

// 验证计算是否正确（根据游戏模式）
export function validateCalculation(
  mode: GameMode,
  toolCards: ToolCard[],
  targetValue: number,
  calculation: Calculation
): { isValid: boolean; error?: string } {
  
  // 检查使用的卡牌是否存在
  const usedCardIds = calculation.used_cards
  const usedCards = toolCards.filter(card => usedCardIds.includes(card.id))
  
  if (usedCards.length !== usedCardIds.length) {
    return { isValid: false, error: '使用了不存在的卡牌' }
  }
  
  // 检查卡牌数量是否符合规则
  const minCards = GAME_CONFIG[mode].min_tool_cards
  const maxCards = GAME_CONFIG[mode].max_tool_cards
  if (usedCards.length < minCards || usedCards.length > maxCards) {
    if (minCards === maxCards) {
      return { isValid: false, error: `必须使用 ${minCards} 张卡牌` }
    } else {
      return { isValid: false, error: `需要使用 ${minCards}-${maxCards} 张卡牌` }
    }
  }
  
  // 入门模式特殊处理（只允许乘法）
  if (mode === 'beginner') {
    
    if (!calculation.expression.includes('×')) {
      return { isValid: false, error: '入门模式只能使用乘法' }
    }
    
    // 验证是否只使用了乘法
    if (/[+\-÷()]/.test(calculation.expression)) {
      return { isValid: false, error: '入门模式只能使用乘法' }
    }
  }
  
  // 获取卡牌可能的数值
  const cardValues: number[] = []
  for (const card of usedCards) {
    if (card.is_king) {
      // 王牌可以是2-9中的任意值，这里需要从表达式中推断
      // 暂时允许所有可能值，具体验证在表达式求值中进行
      for (let val = 2; val <= 9; val++) {
        cardValues.push(val)
      }
    } else {
      cardValues.push(card.value)
    }
  }
  
  // 验证表达式
  const expressionResult = evaluateExpression(calculation.expression, cardValues)
  
  if (!expressionResult.isValid) {
    return { isValid: false, error: expressionResult.error }
  }
  
  // 检查计算结果是否等于目标值
  if (expressionResult.result !== targetValue) {
    return { 
      isValid: false, 
      error: `计算结果 ${expressionResult.result} 不等于目标值 ${targetValue}` 
    }
  }
  
  // 检查结果是否等于声明的结果
  if (expressionResult.result !== calculation.result) {
    return { 
      isValid: false, 
      error: `计算结果不一致` 
    }
  }
  
  return { isValid: true }
}

// 计算玩家得分
export function calculatePlayerScore(
  wonTargetCards: TargetCard[],
  gameMode: GameMode,
  isWinner: boolean
): number {
  let score = 0
  
  // 基础得分：每张目标牌的点数
  score += wonTargetCards.reduce((sum, card) => sum + card.value, 0)
  
  // 模式加成
  const modeBonus = {
    beginner: 1.0,
    classic: 1.2,
    expert: 1.5
  }
  
  score *= modeBonus[gameMode]
  
  // 获胜加成
  if (isWinner) {
    score *= 1.5
  }
  
  return Math.round(score)
}

// 洗牌算法
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}