'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import { GameState, GamePlayer, ToolCard } from '@/types/multiplayer'
import { TargetCard } from '@/types/game'
import { evaluateExpression } from '@/utils/gameLogic'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'

interface MultiplayerGameBoardProps {
  gameState: GameState
  currentUser: { id: number; nickname: string }
  onSubmitSolution: (expression: string, usedCardIds: number[], targetCardId: number) => void
  onPassTurn: () => void
}

export default function MultiplayerGameBoard({ 
  gameState, 
  currentUser, 
  onSubmitSolution,
  onPassTurn 
}: MultiplayerGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [expression, setExpression] = useState('')
  const [isMyTurn, setIsMyTurn] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(0)

  // Convert multiplayer cards to game card types
  const convertTargetCard = (card: import('@/types/multiplayer').TargetCard): TargetCard => ({
    ...card,
    created_at: new Date().toISOString() // Add missing field
  })

  const convertToolCard = (card: import('@/types/multiplayer').ToolCard): import('@/types/game').ToolCard => ({
    ...card,
    created_at: new Date().toISOString() // Add missing field
  })

  // Check if it's current user's turn
  useEffect(() => {
    const currentPlayer = gameState.players.find(p => p.userId === gameState.currentPlayerId)
    setIsMyTurn(currentPlayer?.userId === currentUser.id)
  }, [gameState.currentPlayerId, currentUser.id])

  // Timer countdown
  useEffect(() => {
    if (!isMyTurn || gameState.gameStatus !== 'playing') return

    const timer = setInterval(() => {
      if (gameState.roundStartTime) {
        const limitMs = Math.max(0, (gameState.timeLimit ?? 25) * 1000)
        const elapsed = Date.now() - gameState.roundStartTime
        const remaining = Math.max(0, limitMs - elapsed)
        setTimeRemaining(Math.ceil(remaining / 1000))

        if (remaining <= 0) {
          handlePassTurn()
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [isMyTurn, gameState.roundStartTime, gameState.gameStatus])

  const handleCardSelect = (card: ToolCard) => {
    if (!isMyTurn) {
      toast.error('现在不是你的回合')
      return
    }

    const isSelected = selectedCards.some(c => c.id === card.id)
    
    if (isSelected) {
      setSelectedCards(prev => prev.filter(c => c.id !== card.id))
    } else {
      if (selectedCards.length < 3) {
        setSelectedCards(prev => [...prev, card])
      } else {
        toast.error('最多只能选择3张工具牌')
      }
    }
  }

  const insertNumber = (card: ToolCard) => {
    if (!isMyTurn) return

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
    if (!isMyTurn) return
    setExpression(prev => prev + ` ${op} `)
  }

  const insertParenthesis = (type: '(' | ')') => {
    if (!isMyTurn) return
    setExpression(prev => prev + type)
  }

  const clearExpression = () => {
    if (!isMyTurn) return
    setExpression('')
  }

  const handleSubmitSolution = (targetCard: import('@/types/multiplayer').TargetCard) => {
    if (!isMyTurn) {
      toast.error('现在不是你的回合')
      return
    }

    if (!expression.trim()) {
      toast.error('请输入计算表达式')
      return
    }

    if (selectedCards.length === 0) {
      toast.error('请先选择卡牌')
      return
    }

    // Validate expression locally first
    const availableValues = selectedCards.map(card => {
      if (card.is_king) {
        return [2, 3, 4, 5, 6, 7, 8, 9] // All possible king values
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

    // Submit solution to server
    onSubmitSolution(expression, selectedCards.map(c => c.id), targetCard.id)
    
    // Clear local state
    setSelectedCards([])
    setExpression('')
  }

  const handlePassTurn = () => {
    if (!isMyTurn) {
      toast.error('现在不是你的回合')
      return
    }

    onPassTurn()
    setSelectedCards([])
    setExpression('')
  }

  const getCurrentPlayer = () => {
    return gameState.players.find(p => p.userId === gameState.currentPlayerId)
  }

  const getMyPlayer = () => {
    return gameState.players.find(p => p.userId === currentUser.id)
  }

  return (
    <div className="space-y-6">
      {/* Game Status */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              回合 {gameState.currentRound}
            </div>
            <div className="text-sm text-gray-600">当前回合</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {gameState.targetsOnTable.length}
            </div>
            <div className="text-sm text-gray-600">目标牌</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {gameState.toolsOnTable.length}
            </div>
            <div className="text-sm text-gray-600">工具牌</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${isMyTurn ? 'text-orange-600' : 'text-gray-400'}`}>
              {isMyTurn ? timeRemaining : '-'}
            </div>
            <div className="text-sm text-gray-600">剩余时间</div>
          </div>
        </div>
      </div>

      {/* Current Player Indicator */}
      {getCurrentPlayer() && (
        <div className={`text-center p-4 rounded-lg ${
          isMyTurn ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'
        }`}>
          {isMyTurn 
            ? '🎯 轮到你了！快速找出计算解法' 
            : `等待 ${getCurrentPlayer()?.nickname} 的回合`
          }
        </div>
      )}

      {/* Game Board */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Target Cards */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-center">🎯 目标牌</h2>
          <div className="space-y-3">
            {gameState.targetsOnTable.map((card, index) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleSubmitSolution(card)}
                className={`cursor-pointer transition-all ${
                  isMyTurn ? 'hover:scale-105' : 'opacity-60'
                }`}
              >
                <TargetCardComponent
                  card={convertTargetCard(card)}
                  isHighlighted={false}
                  size="md"
                  showTooltip
                />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Tool Cards */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-center">🃏 工具牌</h2>
          <div className="grid grid-cols-3 gap-2">
            {gameState.toolsOnTable.map((card, index) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => handleCardSelect(card)}
                className={`cursor-pointer transition-all ${
                  !isMyTurn ? 'opacity-60' : ''
                }`}
              >
                <ToolCardComponent
                  card={convertToolCard(card)}
                  isSelected={selectedCards.some(c => c.id === card.id)}
                  isDisabled={!isMyTurn}
                  size="sm"
                  showTooltip
                />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Calculator */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-center">🧮 计算器</h2>
          
          {/* Expression Display */}
          <div className="bg-gray-100 rounded-lg p-4 mb-4 min-h-[60px] flex items-center">
            <input
              type="text"
              value={expression}
              onChange={(e) => isMyTurn && setExpression(e.target.value)}
              placeholder={isMyTurn ? "输入数学表达式..." : "等待你的回合..."}
              disabled={!isMyTurn}
              className="w-full bg-transparent text-lg outline-none disabled:cursor-not-allowed"
            />
          </div>

          {/* Selected Cards */}
          {selectedCards.length > 0 && (
            <div className="mb-4">
              <div className="text-sm text-gray-600 mb-2">选中的卡牌:</div>
              <div className="flex gap-2 flex-wrap">
                {selectedCards.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => insertNumber(card)}
                    disabled={!isMyTurn}
                    className="px-3 py-1 bg-blue-100 text-blue-600 rounded text-sm hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {card.is_king ? '👑' : card.value}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Operators */}
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {['+', '-', '×', '÷'].map(op => (
                <button 
                  key={op}
                  onClick={() => insertOperator(op)} 
                  disabled={!isMyTurn}
                  className="btn-secondary py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {op}
                </button>
              ))}
            </div>
            
            {/* Parentheses */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => insertParenthesis('(')} 
                disabled={!isMyTurn}
                className="btn-secondary py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                (
              </button>
              <button 
                onClick={() => insertParenthesis(')')} 
                disabled={!isMyTurn}
                className="btn-secondary py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                )
              </button>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex gap-2 mt-4">
            <button 
              onClick={clearExpression} 
              disabled={!isMyTurn}
              className="btn-danger flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              清除
            </button>
            <button 
              onClick={handlePassTurn} 
              disabled={!isMyTurn}
              className="btn-secondary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              跳过
            </button>
          </div>

          {!isMyTurn && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-gray-600 text-sm">
              等待你的回合...
            </div>
          )}
        </div>
      </div>

      {/* Players Score Board */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-semibold mb-4 text-center">👥 玩家得分</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {gameState.players.map((player, index) => (
            <motion.div
              key={player.userId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-lg border-2 text-center ${
                player.userId === gameState.currentPlayerId 
                  ? 'border-orange-500 bg-orange-50' 
                  : 'border-gray-200 bg-gray-50'
              }`}
            >
              <div className="font-semibold text-lg">{player.nickname}</div>
              <div className="text-2xl font-bold text-blue-600">{player.score}</div>
              <div className="text-sm text-gray-600">{player.wonCards.length} 张目标牌</div>
              {player.userId === currentUser.id && (
                <div className="text-xs text-green-600 mt-1">你</div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Game Rules */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold mb-4">📋 4人对战规则</h3>
        <ul className="space-y-2 text-gray-600 text-sm">
          <li>• 4名玩家轮流进行，每回合30秒思考时间</li>
          <li>• 使用桌面上的工具牌构建数学表达式</li>
          <li>• 计算结果等于目标牌数值即可获得该目标牌</li>
          <li>• 王牌(👑)可以变成2-9中的任意数字</li>
          <li>• 获得目标牌最多的玩家获胜</li>
          <li>• 如果无法计算可以选择"跳过"</li>
        </ul>
      </div>
    </div>
  )
}
