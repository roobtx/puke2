'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface ImprovedDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function ImprovedDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: ImprovedDDZGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [expression, setExpression] = useState('')
  const [calcDisplay, setCalcDisplay] = useState('0')
  const [selectedTargets, setSelectedTargets] = useState<TargetCard[]>([])
  const [currentOperation, setCurrentOperation] = useState<string>('')

  const currentPlayer = gameState.players?.find(p => p.userId.toString() === currentUserId.toString())
  const otherPlayers = gameState.players?.filter(p => p.userId.toString() !== currentUserId.toString()) || []
  const isMyTurn = gameState.currentPlayerId?.toString() === currentUserId.toString()
  const targets = gameState.targetsOnTable || []

  // 调试日志
  console.log('ImprovedDDZ Debug:', {
    currentUserId,
    currentPlayer: currentPlayer ? {
      userId: currentPlayer.userId,
      nickname: currentPlayer.nickname,
      handCards: currentPlayer.handCards?.length || 0
    } : 'NOT FOUND',
    otherPlayers: otherPlayers.length,
    isMyTurn,
    targetsCount: targets.length
  })

  // 转换卡牌数据
  const convertToolCard = (card: any): ToolCard => ({
    id: card.id,
    value: card.value || 0,
    color: card.color || 'black',
    is_king: Boolean(card.is_king),
    image_path: card.image_path || ''
  })

  const convertTargetCard = (card: any): TargetCard => ({
    id: card.id,
    value: card.value || 0,
    image_path: card.image_path || ''
  })

  // 处理手牌点击
  const handleCardSelect = (card: ToolCard) => {
    if (!isMyTurn) {
      toast.error('还没轮到你！')
      return
    }

    const isSelected = selectedCards.some(c => c.id === card.id)
    let newSelection: ToolCard[]

    if (isSelected) {
      newSelection = selectedCards.filter(c => c.id !== card.id)
    } else {
      if (selectedCards.length >= 3) {
        toast.error('最多选择3张手牌')
        return
      }
      newSelection = [...selectedCards, card]
    }

    setSelectedCards(newSelection)
    onSelectCards?.(newSelection)
  }

  // 处理目标牌点击
  const handleTargetCardClick = (card: TargetCard) => {
    if (!isMyTurn) {
      toast.error('还没轮到你！')
      return
    }

    const isSelected = selectedTargets.some(t => t.id === card.id)
    if (isSelected) {
      setSelectedTargets(selectedTargets.filter(t => t.id !== card.id))
    } else {
      setSelectedTargets([card]) // 只能选择一个目标牌
    }
  }

  // 计算器操作
  const handleCalculatorButton = (value: string) => {
    if (!isMyTurn) return

    if (['+', '-', '×', '÷'].includes(value)) {
      setCurrentOperation(value)
      
      if (selectedCards.length >= 2) {
        const values = selectedCards.map(c => c.is_king ? 'K' : c.value)
        const op = value
        const expr = values.join(` ${op} `)
        setExpression(expr)
        setCalcDisplay(expr)
      }
    } else if (value === '←') {
      setCalcDisplay('0')
      setExpression('')
    }
  }

  // 提交答案
  const handleSubmit = () => {
    if (!isMyTurn) {
      toast.error('还没轮到你！')
      return
    }

    if (selectedCards.length < 2) {
      toast.error('请选择至少2张手牌')
      return
    }

    if (selectedTargets.length === 0) {
      toast.error('请选择目标牌')
      return
    }

    // 自动构建表达式
    if (currentOperation && selectedCards.length >= 2) {
      const values = selectedCards.map(c => c.is_king ? 9 : c.value) // 简化：王牌当9用
      let result = values[0]
      
      for (let i = 1; i < values.length; i++) {
        switch (currentOperation) {
          case '+':
            result += values[i]
            break
          case '-':
            result -= values[i]
            break
          case '×':
            result *= values[i]
            break
          case '÷':
            result /= values[i]
            break
        }
      }

      const targetValue = selectedTargets[0].value
      if (Math.abs(result - targetValue) < 0.001) {
        const expr = values.join(` ${currentOperation} `)
        onSubmitAnswer(expr, selectedTargets)
        
        // 清空选择
        setSelectedCards([])
        setSelectedTargets([])
        setExpression('')
        setCalcDisplay('0')
        setCurrentOperation('')
        
        toast.success('答案正确！')
      } else {
        toast.error(`计算结果 ${result} 不等于目标值 ${targetValue}`)
      }
    } else {
      toast.error('请构建完整的表达式')
    }
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* 城市背景 */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'url(/background-city.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/40" />
      </div>

      {/* 游戏主界面 */}
      <div className="relative z-10 w-full h-full">
        {/* 顶部信息 */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-6 py-2 rounded-full">
          <span className="text-lg font-bold">回合 {gameState.currentRound || 1}</span>
        </div>

        {/* 左上角玩家 */}
        {otherPlayers[0] && (
          <div className="absolute top-20 left-8">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-4 shadow-2xl">
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl font-bold text-blue-600">
                  {otherPlayers[0].nickname?.charAt(0).toUpperCase()}
                </div>
                <div className="text-white">
                  <div className="font-bold">{otherPlayers[0].nickname}</div>
                  <div className="text-sm">分数: {otherPlayers[0].score || 0}</div>
                </div>
              </div>
              <div className="flex -space-x-2">
                {Array.from({length: Math.min(otherPlayers[0].handCards?.length || 0, 5)}).map((_, i) => (
                  <div key={i} className="w-8 h-12 bg-blue-800 border border-white rounded transform rotate-12" 
                       style={{transform: `rotate(${i * 5 - 10}deg)`}} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 右上角玩家 */}
        {otherPlayers[1] && (
          <div className="absolute top-20 right-8">
            <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-4 shadow-2xl">
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl font-bold text-green-600">
                  {otherPlayers[1].nickname?.charAt(0).toUpperCase()}
                </div>
                <div className="text-white">
                  <div className="font-bold">{otherPlayers[1].nickname}</div>
                  <div className="text-sm">分数: {otherPlayers[1].score || 0}</div>
                </div>
              </div>
              <div className="flex -space-x-2">
                {Array.from({length: Math.min(otherPlayers[1].handCards?.length || 0, 5)}).map((_, i) => (
                  <div key={i} className="w-8 h-12 bg-green-800 border border-white rounded transform rotate-12" 
                       style={{transform: `rotate(${-i * 5 + 10}deg)`}} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 中央桌面区域 */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {/* 木质桌面 */}
          <div className="relative">
            <div 
              className="w-96 h-64 bg-gradient-to-br from-amber-600 via-amber-500 to-amber-700 rounded-2xl shadow-2xl border-8 border-amber-800"
              style={{
                transform: 'perspective(600px) rotateX(25deg)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
              }}
            >
              {/* 木纹效果 */}
              <div className="absolute inset-0 rounded-xl opacity-30"
                   style={{
                     backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(139,69,19,0.4) 3px, rgba(139,69,19,0.4) 6px)'
                   }} />
            </div>

            {/* 目标牌 */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex space-x-4">
                {targets.slice(0, 4).map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ scale: 0, rotate: 180 }}
                    animate={{ 
                      scale: 1, 
                      rotate: index * 8 - 12,
                      y: index * -2 
                    }}
                    transition={{ delay: index * 0.2 }}
                    className={`cursor-pointer transform transition-all hover:scale-110 ${
                      selectedTargets.some(t => t.id === card.id) 
                        ? 'ring-4 ring-yellow-400 scale-110' 
                        : ''
                    }`}
                    onClick={() => handleTargetCardClick(card)}
                    style={{
                      filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.6))'
                    }}
                  >
                    <TargetCardComponent
                      card={convertTargetCard(card)}
                      isSelected={selectedTargets.some(t => t.id === card.id)}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 底部当前玩家区域 */}
        <div className="absolute bottom-0 left-0 right-0">
          <div className="bg-gradient-to-t from-black/90 via-black/60 to-transparent p-6">
            {/* 当前玩家信息 */}
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl px-6 py-3 shadow-xl">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-lg font-bold text-purple-600">
                    {currentPlayer?.nickname?.charAt(0).toUpperCase() || 'P'}
                  </div>
                  <div className="text-white">
                    <div className="font-bold">{currentPlayer?.nickname || '玩家'}</div>
                    <div className="text-sm">分数: {currentPlayer?.score || 0}</div>
                  </div>
                  {isMyTurn && (
                    <div className="bg-yellow-400 text-black px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                      你的回合
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 手牌区域 */}
            <div className="flex justify-center mb-6">
              <div className="flex space-x-3">
                {currentPlayer?.handCards?.slice(0, 8).map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ 
                      y: selectedCards.some(c => c.id === card.id) ? -20 : 0, 
                      opacity: 1,
                      scale: selectedCards.some(c => c.id === card.id) ? 1.1 : 1
                    }}
                    transition={{ delay: index * 0.1 }}
                    className={`cursor-pointer transform transition-all hover:scale-105 hover:-translate-y-2 ${
                      selectedCards.some(c => c.id === card.id)
                        ? 'ring-4 ring-blue-400'
                        : ''
                    } ${!isMyTurn ? 'opacity-50' : ''}`}
                    onClick={() => handleCardSelect(convertToolCard(card))}
                    style={{
                      filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))'
                    }}
                  >
                    <ToolCardComponent
                      card={convertToolCard(card)}
                      isSelected={selectedCards.some(c => c.id === card.id)}
                      isDisabled={false} // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌
                      size="lg"
                    />
                  </motion.div>
                )) || (
                  <div className="text-white text-center py-8">
                    <div className="text-xl">没有手牌</div>
                    <div className="text-sm text-gray-400">等待发牌...</div>
                  </div>
                )}
              </div>
            </div>

            {/* 操作区域 */}
            <div className="flex justify-center space-x-4">
              {/* 运算符按钮 */}
              <div className="flex space-x-2">
                {['+', '-', '×', '÷'].map(op => (
                  <button
                    key={op}
                    onClick={() => handleCalculatorButton(op)}
                    disabled={!isMyTurn || selectedCards.length < 2}
                    className={`w-12 h-12 rounded-lg font-bold text-xl transition-all ${
                      currentOperation === op
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-white hover:bg-gray-600'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {op}
                  </button>
                ))}
              </div>

              {/* 表达式显示 */}
              <div className="bg-gray-800 text-white px-4 py-3 rounded-lg min-w-32 text-center font-mono">
                {calcDisplay}
              </div>

              {/* 操作按钮 */}
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-bold transition-all"
              >
                提交
              </button>

              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-bold transition-all"
              >
                跳过
              </button>
            </div>
          </div>
        </div>

        {/* 离开游戏按钮 */}
        <button
          onClick={() => window.history.back()}
          className="fixed top-4 right-4 z-50 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow-lg font-bold"
        >
          离开游戏
        </button>
      </div>
    </div>
  )
}