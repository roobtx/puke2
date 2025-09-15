'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'
import { getRandomCards, createUser } from '@/lib/api'
import { ToolCard as ToolCardType, TargetCard as TargetCardType, GameState } from '@/types/game'
import { evaluateExpression, calculatePlayerScore, GAME_CONFIG } from '@/utils/gameLogic'
import Calculator from '@/components/Calculator'
import ToolCard from '@/components/Card/ToolCard'
import TargetCard from '@/components/Card/TargetCard'

export default function ClassicGamePage() {
  const [gameState, setGameState] = useState<GameState>({
    toolCards: [],
    targetCards: [],
    selectedCards: [],
    currentExpression: '',
    currentResult: 0,
    wonCards: [],
    gameMode: 'classic',
    isGameActive: false
  })
  const [isLoading, setIsLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<string>('Player1')
  const [expression, setExpression] = useState('')
  const [calculatorResult, setCalculatorResult] = useState<{ expression: string, result: number } | null>(null)

  useEffect(() => {
    initializeGame()
  }, [])

  const initializeGame = async () => {
    setIsLoading(true)
    try {
      await createUser({ username: currentUser, nickname: currentUser })
      
      const response = await getRandomCards(9, 4)
      if (response.success && response.data) {
        setGameState(prev => ({
          ...prev,
          toolCards: response.data!.tool_cards,
          targetCards: response.data!.target_cards,
          isGameActive: true
        }))
        toast.success('经典模式游戏开始！')
      } else {
        toast.error('游戏初始化失败')
      }
    } catch (error) {
      console.error('Initialize game error:', error)
      toast.error(error instanceof Error ? error.message : '游戏初始化失败')
    } finally {
      setIsLoading(false)
    }
  }

  const selectCard = (card: ToolCardType) => {
    if (!gameState.isGameActive) return
    
    const isSelected = gameState.selectedCards.some(c => c.id === card.id)
    
    if (isSelected) {
      setGameState(prev => ({
        ...prev,
        selectedCards: prev.selectedCards.filter(c => c.id !== card.id)
      }))
    } else {
      if (gameState.selectedCards.length < GAME_CONFIG.classic.max_tool_cards) {
        setGameState(prev => ({
          ...prev,
          selectedCards: [...prev.selectedCards, card]
        }))
      } else {
        toast.error('经典模式最多选择3张卡牌')
      }
    }
  }

  const insertNumber = (card: ToolCardType) => {
    if (card.is_king) {
      // For king cards, let user choose value
      const value = prompt('王牌可以是2-9中的任意数字，请输入:')
      if (value && /^[2-9]$/.test(value)) {
        setExpression(prev => prev + value)
      }
    } else {
      setExpression(prev => prev + card.value.toString())
    }
  }

  const insertOperator = (op: string) => {
    setExpression(prev => prev + ` ${op} `)
  }

  const insertParenthesis = (type: '(' | ')') => {
    setExpression(prev => prev + type)
  }

  const clearExpression = () => {
    setExpression('')
  }

  const calculateExpression = (targetCard: TargetCardType) => {
    if (!expression.trim()) {
      toast.error('请输入计算表达式')
      return
    }

    const minCards = GAME_CONFIG.classic.min_tool_cards
    const maxCards = GAME_CONFIG.classic.max_tool_cards
    if (gameState.selectedCards.length < minCards || gameState.selectedCards.length > maxCards) {
      if (minCards === maxCards) {
        toast.error(`请选择${minCards}张卡牌`)
      } else {
        toast.error(`请选择${minCards}-${maxCards}张卡牌`)
      }
      return
    }

    // Get available card values
    const availableValues = gameState.selectedCards.map(card => {
      if (card.is_king) {
        // For king cards, extract all numbers from expression
        return [2, 3, 4, 5, 6, 7, 8, 9]
      }
      return [card.value]
    }).flat()

    const result = evaluateExpression(expression, availableValues)

    if (!result.isValid) {
      toast.error(result.error || '表达式计算错误')
      return
    }

    if (result.result !== targetCard.value) {
      toast.error(`计算结果 ${result.result} 不等于目标值 ${targetCard.value}`)
      return
    }

    // Success!
    toast.success(`🎉 正确！${expression} = ${result.result}`)

    // Remove used cards and won target card
    setGameState(prev => ({
      ...prev,
      toolCards: prev.toolCards.filter(c => 
        !prev.selectedCards.some(sc => sc.id === c.id)
      ),
      targetCards: prev.targetCards.filter(c => c.id !== targetCard.id),
      wonCards: [...prev.wonCards, targetCard],
      selectedCards: [],
      currentExpression: expression,
      currentResult: result.result || 0
    }))

    setExpression('')

    // Check if game is won
    if (gameState.targetCards.length === 1) {
      setTimeout(() => {
        const score = calculatePlayerScore([...gameState.wonCards, targetCard], 'classic', true)
        toast.success(`🎉 恭喜获胜！得分: ${score}`)
        setGameState(prev => ({ ...prev, isGameActive: false }))
      }, 1000)
    }
  }

  const resetGame = () => {
    setGameState({
      toolCards: [],
      targetCards: [],
      selectedCards: [],
      currentExpression: '',
      currentResult: 0,
      wonCards: [],
      gameMode: 'classic',
      isGameActive: false
    })
    setExpression('')
    initializeGame()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">正在初始化经典模式...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-blue-600 mb-2">🧠 经典模式</h1>
          <p className="text-gray-600 mb-4">使用四则运算和括号，最多选择3张工具牌</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/" className="btn-secondary">
              返回首页
            </Link>
            <button onClick={resetGame} className="btn-primary">
              重新开始
            </button>
          </div>
        </div>

        {/* Game Stats */}
        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-8">
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{gameState.wonCards.length}</div>
              <div className="text-sm text-gray-600">已获得目标牌</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{gameState.targetCards.length}</div>
              <div className="text-sm text-gray-600">剩余目标牌</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{gameState.toolCards.length}</div>
              <div className="text-sm text-gray-600">可用工具牌</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{gameState.selectedCards.length}/{GAME_CONFIG.classic.max_tool_cards}</div>
              <div className="text-sm text-gray-600">已选择卡牌</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Target Cards */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🎯 目标牌</h2>
            <div className="space-y-4">
              {gameState.targetCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-lg p-4 text-center cursor-pointer hover:shadow-md transition-all"
                  onClick={() => calculateExpression(card)}
                >
                  <div className="text-3xl font-bold text-orange-600 mb-2">{card.value}</div>
                  <div className="text-sm text-gray-600">点击验证计算</div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Tool Cards */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <div className="mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-center">🃏 工具牌</h2>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-3 gap-2 sm:gap-3">
              {gameState.toolCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`game-card ${
                    gameState.selectedCards.some(c => c.id === card.id) ? 'selected' : ''
                  }`}
                  onClick={() => selectCard(card)}
                >
                  <div className="p-2 h-full flex flex-col justify-center items-center">
                    <div className={`text-lg font-bold ${
                      card.color === 'red' ? 'text-red-500' :
                      card.color === 'blue' ? 'text-blue-500' : 'text-gray-800'
                    }`}>
                      {card.is_king ? '👑' : card.value}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {card.color === 'red' ? '红' : card.color === 'blue' ? '蓝' : '黑'}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Calculator */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🧮 计算器</h2>
            
            {/* Expression Display */}
            <div className="bg-gray-100 rounded-lg p-4 mb-4 min-h-[60px] flex items-center">
              <input
                type="text"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                placeholder="输入数学表达式..."
                className="w-full bg-transparent text-lg outline-none"
              />
            </div>

            {/* Quick Insert Selected Cards */}
            {gameState.selectedCards.length > 0 && (
              <div className="mb-4">
                <div className="text-sm text-gray-600 mb-2">选中的卡牌:</div>
                <div className="flex gap-2 flex-wrap">
                  {gameState.selectedCards.map((card) => (
                    <button
                      key={card.id}
                      onClick={() => insertNumber(card)}
                      className="px-3 py-1 bg-blue-100 text-blue-600 rounded text-sm hover:bg-blue-200"
                    >
                      {card.is_king ? '👑' : card.value}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
                {/* Operators */}
                <div className="grid grid-cols-4 gap-2">
                  <button onClick={() => insertOperator('+')} className="btn-secondary py-3 text-lg">+</button>
                  <button onClick={() => insertOperator('-')} className="btn-secondary py-3 text-lg">-</button>
                  <button onClick={() => insertOperator('×')} className="btn-secondary py-3 text-lg">×</button>
                  <button onClick={() => insertOperator('÷')} className="btn-secondary py-3 text-lg">÷</button>
                </div>
                
                {/* Parentheses */}
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => insertParenthesis('(')} className="btn-secondary py-3 text-lg">(</button>
                  <button onClick={() => insertParenthesis(')')} className="btn-secondary py-3 text-lg">)</button>
                </div>
                
                {/* Numbers */}
                <div className="grid grid-cols-3 gap-2">
                  {[1,2,3,4,5,6,7,8,9].map(num => (
                    <button 
                      key={num}
                      onClick={() => setExpression(prev => prev + num.toString())}
                      className="btn-secondary py-3 text-lg"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

            <div className="flex gap-2 mt-4">
              <button onClick={clearExpression} className="btn-danger flex-1">
                清除
              </button>
            </div>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">
                1. 选择工具牌
                <br />
                2. 构建数学表达式
                <br />
                3. 点击目标牌验证
              </p>
            </div>
          </div>
        </div>

        {/* Won Cards Display */}
        {gameState.wonCards.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl shadow-lg p-6"
          >
            <h3 className="text-lg font-semibold mb-4 text-center text-green-600">🏆 已获得的目标牌</h3>
            <div className="flex justify-center gap-3 flex-wrap">
              {gameState.wonCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="w-16 h-16 bg-gradient-to-br from-yellow-200 to-orange-200 rounded-lg flex items-center justify-center"
                >
                  <div className="text-xl font-bold text-orange-600">{card.value}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Game Rules */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">📋 游戏规则</h3>
          <ul className="space-y-2 text-gray-600">
            <li>• 选择2-3张工具牌，使用四则运算(+、-、×、÷)和括号</li>
            <li>• 王牌(👑)可以变成2-9中的任意数字</li>
            <li>• 构建数学表达式，计算结果等于目标牌数值</li>
            <li>• 可以使用括号改变运算优先级</li>
            <li>• 获得所有目标牌即为获胜</li>
          </ul>
        </div>
      </div>
    </div>
  )
}