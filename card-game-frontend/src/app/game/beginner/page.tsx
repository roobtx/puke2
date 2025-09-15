'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'
import { getRandomCards, createUser } from '@/lib/api'
import { ToolCard as ToolCardType, TargetCard as TargetCardType, GameState } from '@/types/game'
import { validateCalculation, calculatePlayerScore, GAME_CONFIG } from '@/utils/gameLogic'
import Calculator from '@/components/Calculator'
import ToolCard from '@/components/Card/ToolCard'
import TargetCard from '@/components/Card/TargetCard'
import MobileGameBoard from '@/components/Game/MobileGameBoard'

export default function BeginnerGamePage() {
  const [gameState, setGameState] = useState<GameState>({
    toolCards: [],
    targetCards: [],
    selectedCards: [],
    currentExpression: '',
    currentResult: 0,
    wonCards: [],
    gameMode: 'beginner',
    isGameActive: false
  })
  const [isLoading, setIsLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<string>('Player1')
  const [calculatorResult, setCalculatorResult] = useState<{ expression: string, result: number } | null>(null)

  useEffect(() => {
    initializeGame()
  }, [])

  const initializeGame = async () => {
    setIsLoading(true)
    try {
      // Create/get user
      await createUser({ username: currentUser, nickname: currentUser })
      
      // Get random cards for the game
      const response = await getRandomCards(8, 4) // More tool cards for better gameplay
      if (response.success && response.data) {
        setGameState(prev => ({
          ...prev,
          toolCards: response.data!.tool_cards,
          targetCards: response.data!.target_cards,
          isGameActive: true
        }))
        toast.success('游戏初始化成功！')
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
      // Deselect card
      setGameState(prev => ({
        ...prev,
        selectedCards: prev.selectedCards.filter(c => c.id !== card.id)
      }))
    } else {
      // Select card (limit to 2 for beginner mode)
      if (gameState.selectedCards.length < GAME_CONFIG.beginner.max_tool_cards) {
        setGameState(prev => ({
          ...prev,
          selectedCards: [...prev.selectedCards, card]
        }))
      } else {
        toast.error('入门模式只能选择2张卡牌')
      }
    }
  }

  const handleCalculatorResult = (expression: string, result: number) => {
    setCalculatorResult({ expression, result })
    setGameState(prev => ({
      ...prev,
      currentExpression: expression,
      currentResult: result
    }))
    
    // Check if result matches any target card
    const matchingTarget = gameState.targetCards.find(card => card.value === result)
    if (matchingTarget) {
      toast.success(`🎯 计算正确！${expression} = ${result}`)
      // Auto-select the matching target for confirmation
    } else {
      toast(`计算结果: ${result}`, { icon: '🧮' })
    }
  }

  const calculateResult = (targetCard: TargetCardType) => {
    // Use calculator result if available
    if (calculatorResult && calculatorResult.result === targetCard.value) {
      toast.success(`正确！${calculatorResult.expression} = ${calculatorResult.result}`)
      
      // Remove won target card
      setGameState(prev => ({
        ...prev,
        targetCards: prev.targetCards.filter(c => c.id !== targetCard.id),
        wonCards: [...prev.wonCards, targetCard],
        selectedCards: [],
        currentExpression: calculatorResult.expression,
        currentResult: calculatorResult.result
      }))

      // Reset calculator result
      setCalculatorResult(null)

      // Check if game is won
      if (gameState.targetCards.length === 1) {
        setTimeout(() => {
          const score = calculatePlayerScore([...gameState.wonCards, targetCard], 'beginner', true)
          toast.success(`🎉 恭喜获胜！得分: ${score}`)
          setGameState(prev => ({ ...prev, isGameActive: false }))
        }, 1000)
      }
      return
    }

    // Legacy logic for direct card calculation (fallback)
    const minCards = GAME_CONFIG.beginner.min_tool_cards
    const maxCards = GAME_CONFIG.beginner.max_tool_cards
    if (gameState.selectedCards.length < minCards || gameState.selectedCards.length > maxCards) {
      if (minCards === maxCards) {
        toast.error(`请选择${minCards}张工具牌`)
      } else {
        toast.error(`请选择${minCards}-${maxCards}张工具牌`)
      }
      return
    }

    const [card1, card2] = gameState.selectedCards
    const val1 = card1.is_king ? 0 : card1.value
    const val2 = card2.is_king ? 0 : card2.value

    // For king cards, try to find suitable values
    let bestResult: {
      val1: number
      val2: number
      expression: string
      result: number
    } | null = null
    if (card1.is_king || card2.is_king) {
      for (let i = 2; i <= 9; i++) {
        for (let j = 2; j <= 9; j++) {
          const testVal1 = card1.is_king ? i : val1
          const testVal2 = card2.is_king ? j : val2
          if (testVal1 * testVal2 === targetCard.value) {
            bestResult = {
              val1: testVal1,
              val2: testVal2,
              expression: `${testVal1} × ${testVal2}`,
              result: testVal1 * testVal2
            }
            break
          }
        }
        if (bestResult) break
      }
    } else {
      // Normal cards
      const result = val1 * val2
      if (result === targetCard.value) {
        bestResult = {
          val1,
          val2,
          expression: `${val1} × ${val2}`,
          result
        }
      }
    }

    if (bestResult) {
      // Successful calculation
      toast.success(`正确！${bestResult.expression} = ${bestResult.result}`)
      
      // Remove used cards and won target card
      setGameState(prev => ({
        ...prev,
        toolCards: prev.toolCards.filter(c => 
          !prev.selectedCards.some(sc => sc.id === c.id)
        ),
        targetCards: prev.targetCards.filter(c => c.id !== targetCard.id),
        wonCards: [...prev.wonCards, targetCard],
        selectedCards: [],
        currentExpression: bestResult?.expression || '',
        currentResult: bestResult?.result || 0
      }))

      // Check if game is won
      if (gameState.targetCards.length === 1) {
        setTimeout(() => {
          const score = calculatePlayerScore([...gameState.wonCards, targetCard], 'beginner', true)
          toast.success(`🎉 恭喜获胜！得分: ${score}`)
          setGameState(prev => ({ ...prev, isGameActive: false }))
        }, 1000)
      }
    } else {
      toast.error('计算错误！请检查计算结果')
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
      gameMode: 'beginner',
      isGameActive: false
    })
    initializeGame()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">正在初始化游戏...</p>
        </div>
      </div>
    )
  }

  // Mobile game board (shown on small screens)
  const mobileGameBoard = gameState.isGameActive && (
    <div className="md:hidden">
      <Toaster position="top-center" />
      <MobileGameBoard 
        gameState={gameState}
        onCardSelect={selectCard}
        onCalculatorSubmit={handleCalculatorResult}
        onTargetSelect={calculateResult}
      />
    </div>
  )
  
  // Desktop game board (shown on medium+ screens) 
  const desktopGameBoard = (

    <div className="hidden md:block min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-indigo-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-green-600 mb-2">🎯 入门模式</h1>
          <p className="text-gray-600 mb-4">使用乘法口诀表计算，选择2张工具牌</p>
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
              <div className="text-2xl font-bold text-orange-600">{gameState.selectedCards.length}/2</div>
              <div className="text-sm text-gray-600">已选择卡牌</div>
            </div>
          </div>
        </div>

        {/* Game Board */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Calculator - Primary Interface */}
          <div className="lg:col-span-1">
            <Calculator 
              onCalculate={handleCalculatorResult}
              selectedCards={gameState.selectedCards.map(card => card.is_king ? 0 : card.value)}
              gameMode="beginner"
              disabled={!gameState.isGameActive}
            />
          </div>

          {/* Target Cards */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🎯 目标牌</h2>
              <div className="grid grid-cols-1 gap-4">
                {gameState.targetCards.map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <TargetCard 
                      card={card}
                      isHighlighted={calculatorResult?.result === card.value}
                      size="lg"
                      showTooltip
                      className="cursor-pointer hover:shadow-lg transition-all"
                      onClick={() => calculateResult(card)}
                    />
                    <div className="text-center mt-2">
                      <div className="text-sm text-gray-600">
                        {calculatorResult?.result === card.value ? '✅ 点击获得!' : '点击计算'}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Tool Cards */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold mb-4 text-center">🃏 工具牌</h2>
              <div className="grid grid-cols-4 sm:grid-cols-3 gap-2 sm:gap-3">
                {gameState.toolCards.map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ToolCard
                      card={card}
                      isSelected={gameState.selectedCards.some(c => c.id === card.id)}
                      size="sm"
                      showTooltip
                      onClick={() => selectCard(card)}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Cards Display */}
        {gameState.selectedCards.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-white rounded-xl shadow-lg p-6"
          >
            <h3 className="text-lg font-semibold mb-4 text-center">已选择的卡牌</h3>
            <div className="flex justify-center gap-4">
              {gameState.selectedCards.map((card, index) => (
                <div key={card.id} className="game-card selected">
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
                </div>
              ))}
              {gameState.selectedCards.length === 2 && (
                <div className="flex items-center">
                  <span className="text-2xl mx-2">×</span>
                  <span className="text-lg text-gray-600">= ?</span>
                </div>
              )}
            </div>
            <p className="text-center text-gray-600 mt-4">
              {gameState.selectedCards.length === 2 
                ? '选择一个目标牌进行计算！' 
                : `还需要选择 ${2 - gameState.selectedCards.length} 张卡牌`}
            </p>
          </motion.div>
        )}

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
            <li>• 选择2张工具牌，使用乘法计算</li>
            <li>• 王牌(👑)可以变成2-9中的任意数字</li>
            <li>• 计算结果等于目标牌数值即可获得该目标牌</li>
            <li>• 获得所有目标牌即为获胜</li>
            <li>• 红色工具牌优先级最高，蓝色次之，黑色最低</li>
          </ul>
        </div>
      </div>
    </div>
  )
  
  return (
    <>
      {mobileGameBoard}
      {desktopGameBoard}
    </>
  )
}