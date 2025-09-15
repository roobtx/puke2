'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'
import { getRandomCards, createUser } from '@/lib/api'
import { ToolCard, TargetCard, GameState } from '@/types/game'
import { evaluateExpression, calculatePlayerScore, GAME_CONFIG } from '@/utils/gameLogic'
import ExpertMobileGameBoard from '@/components/Game/ExpertMobileGameBoard'

export default function ExpertGamePage() {
  const [gameState, setGameState] = useState<GameState>({
    toolCards: [],
    targetCards: [],
    selectedCards: [],
    currentExpression: '',
    currentResult: 0,
    wonCards: [],
    gameMode: 'expert',
    isGameActive: false,
    timeRemaining: GAME_CONFIG.expert.time_limit
  })
  const [isLoading, setIsLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<string>('Player1')
  const [expression, setExpression] = useState('')
  const [isRoundActive, setIsRoundActive] = useState(false)

  // Timer countdown
  useEffect(() => {
    let timer: NodeJS.Timeout
    
    if (isRoundActive && gameState.timeRemaining && gameState.timeRemaining > 0) {
      timer = setTimeout(() => {
        setGameState(prev => ({
          ...prev,
          timeRemaining: (prev.timeRemaining || 0) - 1
        }))
      }, 1000)
    } else if (isRoundActive && gameState.timeRemaining === 0) {
      // Time's up!
      handleTimeUp()
    }

    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [gameState.timeRemaining, isRoundActive])

  useEffect(() => {
    initializeGame()
  }, [])

  const initializeGame = async () => {
    setIsLoading(true)
    try {
      await createUser({ username: currentUser, nickname: currentUser })
      
      const response = await getRandomCards(12, 6) // More cards for expert mode
      if (response.success && response.data) {
        setGameState(prev => ({
          ...prev,
          toolCards: response.data!.tool_cards,
          targetCards: response.data!.target_cards,
          isGameActive: true,
          timeRemaining: GAME_CONFIG.expert.time_limit
        }))
        toast.success('高手模式挑战开始！准备好了吗？')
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

  const startRound = () => {
    if (gameState.targetCards.length === 0) {
      toast.error('没有目标牌了')
      return
    }
    
    setIsRoundActive(true)
    setGameState(prev => ({
      ...prev,
      timeRemaining: GAME_CONFIG.expert.time_limit,
      selectedCards: []
    }))
    setExpression('')
    toast.success('🚀 开始抢答！5秒倒计时')
  }

  const handleTimeUp = () => {
    setIsRoundActive(false)
    toast.error('⏰ 时间到！本轮失败')
    
    // Penalty: lose a won card if any
    if (gameState.wonCards.length > 0) {
      const lostCard = gameState.wonCards[gameState.wonCards.length - 1]
      setGameState(prev => ({
        ...prev,
        wonCards: prev.wonCards.slice(0, -1),
        targetCards: [...prev.targetCards, lostCard]
      }))
      toast.error(`😔 失去了目标牌 ${lostCard.value}`)
    }
  }

  const selectCard = (card: ToolCard) => {
    if (!isRoundActive) {
      toast.error('请先开始抢答')
      return
    }
    
    const isSelected = gameState.selectedCards.some(c => c.id === card.id)
    
    if (isSelected) {
      setGameState(prev => ({
        ...prev,
        selectedCards: prev.selectedCards.filter(c => c.id !== card.id)
      }))
    } else {
      if (gameState.selectedCards.length < GAME_CONFIG.expert.max_tool_cards) {
        setGameState(prev => ({
          ...prev,
          selectedCards: [...prev.selectedCards, card]
        }))
      } else {
        toast.error('高手模式最多选择3张卡牌')
      }
    }
  }

  const insertNumber = (card: ToolCard) => {
    if (!isRoundActive) return
    
    if (card.is_king) {
      const value = prompt('王牌可以是2-9中的任意数字，请输入:')
      if (value && /^[2-9]$/.test(value)) {
        setExpression(prev => prev + value)
      }
    } else {
      setExpression(prev => prev + card.value.toString())
    }
  }

  const insertOperator = (op: string) => {
    if (!isRoundActive) return
    setExpression(prev => prev + ` ${op} `)
  }

  const submitAnswer = () => {
    if (!isRoundActive) {
      toast.error('请先开始抢答')
      return
    }

    if (!expression.trim()) {
      toast.error('请输入计算表达式')
      return
    }

    const minCards = GAME_CONFIG.expert.min_tool_cards
    const maxCards = GAME_CONFIG.expert.max_tool_cards
    if (gameState.selectedCards.length < minCards || gameState.selectedCards.length > maxCards) {
      if (minCards === maxCards) {
        toast.error(`请选择${minCards}张卡牌`)
      } else {
        toast.error(`请选择${minCards}-${maxCards}张卡牌`)
      }
      return
    }

    // Find which target card this expression equals
    const availableValues = gameState.selectedCards.map(card => {
      if (card.is_king) {
        return [2, 3, 4, 5, 6, 7, 8, 9]
      }
      return [card.value]
    }).flat()

    const result = evaluateExpression(expression, availableValues)

    if (!result.isValid) {
      // Wrong calculation - penalty
      setIsRoundActive(false)
      toast.error(`❌ 计算错误: ${result.error}`)
      
      // Penalty: lose a won card if any
      if (gameState.wonCards.length > 0) {
        const lostCard = gameState.wonCards[gameState.wonCards.length - 1]
        setGameState(prev => ({
          ...prev,
          wonCards: prev.wonCards.slice(0, -1),
          targetCards: [...prev.targetCards, lostCard]
        }))
        toast.error(`😔 失去了目标牌 ${lostCard.value}`)
      }
      return
    }

    // Check if the result matches any target card
    const matchingCard = gameState.targetCards.find(card => card.value === result.result)

    if (!matchingCard) {
      // No matching target card - penalty
      setIsRoundActive(false)
      toast.error(`❌ 计算结果 ${result.result} 不匹配任何目标牌`)
      
      if (gameState.wonCards.length > 0) {
        const lostCard = gameState.wonCards[gameState.wonCards.length - 1]
        setGameState(prev => ({
          ...prev,
          wonCards: prev.wonCards.slice(0, -1),
          targetCards: [...prev.targetCards, lostCard]
        }))
        toast.error(`😔 失去了目标牌 ${lostCard.value}`)
      }
      return
    }

    // Success!
    setIsRoundActive(false)
    const timeBonus = gameState.timeRemaining || 0
    toast.success(`🎉 正确！${expression} = ${result.result} (剩余时间: ${timeBonus}秒)`)

    // Remove used cards and won target card
    setGameState(prev => ({
      ...prev,
      toolCards: prev.toolCards.filter(c => 
        !prev.selectedCards.some(sc => sc.id === c.id)
      ),
      targetCards: prev.targetCards.filter(c => c.id !== matchingCard.id),
      wonCards: [...prev.wonCards, matchingCard],
      selectedCards: [],
      currentExpression: expression,
      currentResult: result.result || 0
    }))

    setExpression('')

    // Check if game is won
    if (gameState.targetCards.length === 1) {
      setTimeout(() => {
        const score = calculatePlayerScore([...gameState.wonCards, matchingCard], 'expert', true)
        toast.success(`🏆 完美胜利！最终得分: ${score}`)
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
      gameMode: 'expert',
      isGameActive: false,
      timeRemaining: GAME_CONFIG.expert.time_limit
    })
    setExpression('')
    setIsRoundActive(false)
    initializeGame()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-red-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">正在初始化高手模式...</p>
        </div>
      </div>
    )
  }

  // Mobile game board (shown on small screens)
  const mobileGameBoard = gameState.isGameActive && (
    <div className="md:hidden">
      <Toaster position="top-center" />
      <ExpertMobileGameBoard 
        gameState={gameState}
        onCardSelect={selectCard}
        onSubmitAnswer={submitAnswer}
        onStartRound={startRound}
        isRoundActive={isRoundActive}
        expression={expression}
        setExpression={setExpression}
      />
    </div>
  )

  // Desktop game board (shown on medium screens and larger)
  const desktopGameBoard = (
    <div className="hidden md:block min-h-screen bg-gradient-to-br from-purple-50 via-red-50 to-orange-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-purple-600 mb-2">⚡ 高手模式</h1>
          <p className="text-gray-600 mb-4">5秒限时抢答，计算错误有惩罚</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/" className="btn-secondary">
              返回首页
            </Link>
            <button onClick={resetGame} className="btn-primary">
              重新开始
            </button>
          </div>
        </div>

        {/* Timer and Round Control */}
        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-8">
          {/* Timer and Stats - Mobile Stack */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className={`text-3xl sm:text-4xl font-bold ${
                (gameState.timeRemaining || 0) <= 2 ? 'text-red-500' : 'text-green-500'
              }`}>
                {gameState.timeRemaining || 0}
              </div>
              <div className="text-xs sm:text-sm text-gray-600">剩余时间(秒)</div>
            </div>
            
            <div className="text-center">
              <div className="text-xl sm:text-2xl font-bold text-purple-600">{gameState.wonCards.length}</div>
              <div className="text-xs sm:text-sm text-gray-600">获得目标牌</div>
            </div>
            
            <div className="text-center">
              <div className="text-xl sm:text-2xl font-bold text-orange-600">{gameState.selectedCards.length}/{GAME_CONFIG.expert.max_tool_cards}</div>
              <div className="text-xs sm:text-sm text-gray-600">选择卡牌</div>
            </div>
          </div>
          
          {/* Action Button - Full Width on Mobile */}
          <div className="text-center">
            {!isRoundActive ? (
              <button onClick={startRound} className="btn-success w-full sm:w-auto text-base sm:text-lg px-6 py-3">
                🚀 开始抢答
              </button>
            ) : (
              <button onClick={submitAnswer} className="btn-primary w-full sm:w-auto text-base sm:text-lg px-6 py-3">
                💥 提交答案
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Target Cards */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🎯 目标牌</h2>
            <div className="grid grid-cols-3 sm:grid-cols-2 gap-2 sm:gap-3 max-h-80 overflow-y-auto">
              {gameState.targetCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-lg p-4 text-center"
                >
                  <div className="text-2xl font-bold text-orange-600">{card.value}</div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Tool Cards */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🃏 工具牌</h2>
            <div className="grid grid-cols-5 sm:grid-cols-4 gap-1 sm:gap-2 max-h-80 overflow-y-auto">
              {gameState.toolCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className={`game-card ${
                    gameState.selectedCards.some(c => c.id === card.id) ? 'selected' : ''
                  } ${!isRoundActive ? 'opacity-50' : ''}`}
                  onClick={() => selectCard(card)}
                >
                  <div className="p-1 h-full flex flex-col justify-center items-center">
                    <div className={`text-sm font-bold ${
                      card.color === 'red' ? 'text-red-500' :
                      card.color === 'blue' ? 'text-blue-500' : 'text-gray-800'
                    }`}>
                      {card.is_king ? '👑' : card.value}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Fast Calculator */}
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">⚡ 快速计算</h2>
            
            {/* Expression Display */}
            <div className="bg-gray-100 rounded-lg p-3 mb-4 min-h-[50px] flex items-center">
              <input
                type="text"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                placeholder="快速输入表达式..."
                className="w-full bg-transparent text-lg outline-none"
                disabled={!isRoundActive}
              />
            </div>

            {/* Selected Cards Quick Access */}
            {gameState.selectedCards.length > 0 && (
              <div className="mb-4">
                <div className="text-sm text-gray-600 mb-2">选中卡牌:</div>
                <div className="flex gap-2 flex-wrap">
                  {gameState.selectedCards.map((card) => (
                    <button
                      key={card.id}
                      onClick={() => insertNumber(card)}
                      disabled={!isRoundActive}
                      className="px-2 py-1 bg-purple-100 text-purple-600 rounded text-sm hover:bg-purple-200 disabled:opacity-50"
                    >
                      {card.is_king ? '👑' : card.value}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Operators */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <button onClick={() => insertOperator('+')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">+</button>
              <button onClick={() => insertOperator('-')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">-</button>
              <button onClick={() => insertOperator('×')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">×</button>
              <button onClick={() => insertOperator('÷')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">÷</button>
            </div>

            {/* Parentheses */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button onClick={() => setExpression(prev => prev + '(')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">(</button>
              <button onClick={() => setExpression(prev => prev + ')')} disabled={!isRoundActive} className="btn-secondary py-3 text-base disabled:opacity-50">)</button>
            </div>

            <button 
              onClick={() => setExpression('')} 
              disabled={!isRoundActive}
              className="w-full btn-danger disabled:opacity-50"
            >
              清除
            </button>

            <div className="mt-4 p-3 bg-red-50 rounded-lg">
              <p className="text-sm text-red-600 font-semibold">
                ⚠️ 高手模式规则:
                <br />• 5秒限时抢答
                <br />• 计算错误会失去已获得的目标牌
                <br />• 需要精确匹配目标牌数值
              </p>
            </div>
          </div>
        </div>

        {/* Won Cards Display */}
        {gameState.wonCards.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl shadow-lg p-6"
          >
            <h3 className="text-lg font-semibold mb-4 text-center text-purple-600">🏆 已获得的目标牌</h3>
            <div className="flex justify-center gap-3 flex-wrap">
              {gameState.wonCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="w-16 h-16 bg-gradient-to-br from-yellow-200 to-orange-200 rounded-lg flex items-center justify-center border-2 border-purple-200"
                >
                  <div className="text-xl font-bold text-orange-600">{card.value}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Game Rules */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">⚡ 高手模式规则</h3>
          <div className="grid md:grid-cols-2 gap-4 text-gray-600">
            <ul className="space-y-2">
              <li>• 点击"开始抢答"进入5秒倒计时</li>
              <li>• 快速选择2-3张工具牌</li>
              <li>• 构建数学表达式</li>
              <li>• 点击"提交答案"验证</li>
            </ul>
            <ul className="space-y-2 text-red-600">
              <li>• ⚠️ 计算错误会失去最后获得的目标牌</li>
              <li>• ⚠️ 超时未提交也会失去目标牌</li>
              <li>• ⚠️ 表达式结果必须精确匹配目标牌</li>
              <li>• ⚠️ 王牌使用需要快速决策</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Show mobile game board on small screens */}
      {mobileGameBoard}
      
      {/* Show desktop game board on larger screens */}
      {desktopGameBoard}
    </>
  )
}