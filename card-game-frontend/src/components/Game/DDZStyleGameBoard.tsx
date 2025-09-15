'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'
import { validateCalculation } from '@/utils/gameLogic'

interface DDZStyleGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function DDZStyleGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: DDZStyleGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [expression, setExpression] = useState('')
  const [calcDisplay, setCalcDisplay] = useState('0')
  const [selectedTargets, setSelectedTargets] = useState<TargetCard[]>([])
  const [currentOperation, setCurrentOperation] = useState<string>('')

  const currentPlayer = gameState.players?.find(p => p.userId.toString() === currentUserId.toString())
  const otherPlayers = gameState.players?.filter(p => p.userId.toString() !== currentUserId.toString()) || []
  const isMyTurn = gameState.currentPlayerId?.toString() === currentUserId.toString()
  const targets = gameState.targetsOnTable || []

  // 调试信息
  console.log('DDZ Debug:', {
    currentUserId,
    players: gameState.players?.map(p => ({ userId: p.userId, nickname: p.nickname })),
    currentPlayer: currentPlayer ? { userId: currentPlayer.userId, handCards: currentPlayer.handCards?.length } : null,
    isMyTurn,
    targets: targets.length
  })

  // 转换工具卡数据格式
  const convertToolCard = (card: any): ToolCard => ({
    id: card.id,
    value: card.value || 0,
    color: card.color || 'black',
    is_king: card.is_king || false,
    image_path: card.image_path || ''
  })

  // 转换目标卡数据格式
  const convertTargetCard = (card: any): TargetCard => ({
    id: card.id,
    value: card.value || 0,
    image_path: card.image_path || ''
  })

  // 处理手牌选择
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
    
    // 更新表达式显示
    if (newSelection.length > 0) {
      const values = newSelection.map(c => c.is_king ? 'K' : c.value)
      const displayStr = values.join(currentOperation ? ` ${currentOperation} ` : ' ? ')
      setCalcDisplay(displayStr)
      
      if (currentOperation && newSelection.length >= 2) {
        const expr = values.join(` ${currentOperation} `)
        setExpression(expr)
      }
    } else {
      setCalcDisplay('0')
      setExpression('')
    }

    onSelectCards?.(newSelection)
  }

  // 处理目标卡选择
  const handleTargetCardClick = (card: TargetCard) => {
    if (!isMyTurn) {
      toast.error('还没轮到你！')
      return
    }

    const isSelected = selectedTargets.some(t => t.id === card.id)
    if (isSelected) {
      setSelectedTargets(selectedTargets.filter(t => t.id !== card.id))
    } else {
      setSelectedTargets([...selectedTargets, card])
    }
  }

  // 计算器按钮处理
  const handleCalculatorButton = (value: string) => {
    if (!isMyTurn) return

    if (['+', '-', '×', '÷'].includes(value)) {
      setCurrentOperation(value === '×' ? '*' : value === '÷' ? '/' : value)
      
      if (selectedCards.length >= 2) {
        const values = selectedCards.map(c => c.is_king ? 'K' : c.value)
        const op = value === '×' ? '*' : value === '÷' ? '/' : value
        const expr = values.join(` ${op} `)
        setExpression(expr)
        setCalcDisplay(values.join(` ${value} `))
      }
    } else if (value === '(') {
      setExpression(expression + '(')
      setCalcDisplay(calcDisplay === '0' ? '(' : calcDisplay + '(')
    } else if (value === ')') {
      setExpression(expression + ')')
      setCalcDisplay(calcDisplay + ')')
    } else if (value === '←') {
      if (calcDisplay.length > 1) {
        setCalcDisplay(calcDisplay.slice(0, -1))
        setExpression(expression.slice(0, -1))
      } else {
        setCalcDisplay('0')
        setExpression('')
      }
    }
  }

  // 提交答案
  const handleSubmit = () => {
    if (!isMyTurn) {
      toast.error('还没轮到你！')
      return
    }

    if (selectedCards.length === 0) {
      toast.error('请选择手牌')
      return
    }

    if (selectedTargets.length === 0) {
      toast.error('请选择目标牌')
      return
    }

    if (!expression) {
      toast.error('请构建表达式')
      return
    }

    // 简单的表达式验证
    let calculatedResult: number
    try {
      // 替换×和÷为*和/
      const safeExpression = expression.replace(/×/g, '*').replace(/÷/g, '/')
      
      // 简单的数字和运算符验证
      if (!/^[\d+\-*/().\s]+$/.test(safeExpression)) {
        toast.error('表达式包含无效字符')
        return
      }
      
      calculatedResult = eval(safeExpression)
      
      if (!Number.isFinite(calculatedResult)) {
        toast.error('计算结果无效')
        return
      }
    } catch (error) {
      toast.error('表达式计算错误')
      return
    }

    // 检查结果是否匹配目标
    const matchedTargets = selectedTargets.filter(t => Math.abs(t.value - calculatedResult) < 0.001)
    if (matchedTargets.length === 0) {
      toast.error(`计算结果 ${calculatedResult} 不匹配所选目标`)
      return
    }

    onSubmitAnswer(expression, selectedTargets)
    
    // 清空选择
    setSelectedCards([])
    setSelectedTargets([])
    setExpression('')
    setCalcDisplay('0')
    setCurrentOperation('')
  }

  // 渲染玩家区域（大型卡通形象）
  const renderPlayerArea = (player: any, position: 'left' | 'right' | 'top') => {
    if (!player) return null

    const positionClasses = {
      left: 'absolute left-8 top-1/2 -translate-y-1/2',
      right: 'absolute right-8 top-1/2 -translate-y-1/2',
      top: 'absolute top-8 left-1/2 -translate-x-1/2'
    }

    const avatarStyle = {
      left: 'w-48 h-64',
      right: 'w-48 h-64',
      top: 'w-32 h-48'
    }

    return (
      <div className={`${positionClasses[position]} z-20`}>
        {/* 玩家信息卡 */}
        <div className="bg-black/60 rounded-lg px-4 py-2 mb-2 text-white">
          <div className="text-sm font-bold">{player.nickname}</div>
          <div className="text-xs">分数: {player.score || 0}</div>
        </div>

        {/* 大型卡通形象占位 */}
        <div className={`${avatarStyle[position]} bg-gradient-to-b from-blue-400 to-blue-600 rounded-xl shadow-2xl flex items-center justify-center overflow-hidden relative`}>
          {/* 头像占位 */}
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-4xl">
            {player.nickname?.charAt(0).toUpperCase()}
          </div>
          
          {/* 手牌显示区 */}
          {player.handCards && player.handCards.length > 0 && (
            <div className="absolute bottom-4 flex -space-x-4">
              {player.handCards.slice(0, 3).map((card: any, index: number) => (
                <motion.div
                  key={card.id}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: index * 5 - 5 }}
                  className="w-12 h-16 bg-white rounded shadow-lg border-2 border-gray-300"
                >
                  <ToolCardComponent
                    card={convertToolCard(card)}
                    size="sm"
                  />
                </motion.div>
              ))}
              {player.handCards.length > 3 && (
                <div className="w-12 h-16 bg-gray-700 rounded shadow-lg flex items-center justify-center text-white text-xs">
                  +{player.handCards.length - 3}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 回合指示器 */}
        {gameState.currentPlayerId === player.userId && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-3 py-1 rounded-full text-sm font-bold animate-pulse">
            思考中...
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* 城市天际线背景 */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'url(/background-city.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
      </div>

      {/* 游戏主区域 */}
      <div className="relative z-10 w-full h-full flex flex-col">
        {/* 顶部信息栏 */}
        <header className="bg-black/50 backdrop-blur-sm px-4 py-2 flex justify-between items-center">
          <div className="text-white">
            <span className="text-sm">房间: {gameState.roomCode}</span>
          </div>
          <div className="text-white text-center">
            <span className="text-lg font-bold">回合 {gameState.currentRound || 1}</span>
          </div>
          <div className="text-white text-right">
            <span className="text-sm">剩余: {gameState.timeRemaining || 0}s</span>
          </div>
        </header>

        {/* 游戏桌面区域 */}
        <main className="flex-1 relative">
          {/* 左侧玩家 */}
          {otherPlayers[0] && renderPlayerArea(otherPlayers[0], 'left')}
          
          {/* 右侧玩家 */}
          {otherPlayers[1] && renderPlayerArea(otherPlayers[1], 'right')}
          
          {/* 顶部玩家（4人游戏） */}
          {otherPlayers[2] && renderPlayerArea(otherPlayers[2], 'top')}

          {/* 中央游戏桌（梯形透视） */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div 
              className="relative"
              style={{
                width: '60%',
                height: '50%',
                perspective: '1000px'
              }}
            >
              {/* 桌面 */}
              <div
                className="absolute inset-0 bg-gradient-to-b from-yellow-600 via-yellow-500 to-amber-600 rounded-lg shadow-2xl"
                style={{
                  transform: 'rotateX(30deg)',
                  transformStyle: 'preserve-3d',
                  border: '8px solid #8B4513'
                }}
              >
                {/* 木纹效果 */}
                <div className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(139,69,19,0.3) 2px, rgba(139,69,19,0.3) 4px)'
                  }}
                />
              </div>

              {/* 目标牌区域 */}
              {targets.length > 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex space-x-4">
                    {targets.slice(0, 4).map((card, index) => (
                      <motion.div
                        key={card.id}
                        initial={{ scale: 0, rotateY: 180 }}
                        animate={{ scale: 1, rotateY: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`cursor-pointer transform transition-all ${
                          selectedTargets.some(t => t.id === card.id) 
                            ? 'scale-110 ring-4 ring-yellow-400' 
                            : 'hover:scale-105'
                        }`}
                        onClick={() => handleTargetCardClick(card)}
                      >
                        <TargetCardComponent
                          card={convertTargetCard(card)}
                          isSelected={selectedTargets.some(t => t.id === card.id)}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* 底部玩家区域 */}
        <footer className="bg-gradient-to-t from-black/80 to-transparent p-4">
          {/* 当前玩家手牌 */}
          <div className="flex justify-center mb-4">
            <div className="flex space-x-2">
              {currentPlayer?.handCards?.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className={`cursor-pointer transform transition-all ${
                    selectedCards.some(c => c.id === card.id)
                      ? 'scale-125 -translate-y-8 z-10'
                      : 'hover:scale-110 hover:-translate-y-4'
                  } ${!isMyTurn ? 'opacity-50' : ''}`}
                  onClick={() => handleCardSelect(convertToolCard(card))}
                >
                  <ToolCardComponent
                    card={convertToolCard(card)}
                    isSelected={selectedCards.some(c => c.id === card.id)}
                    isDisabled={false} // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌
                    size="lg"
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* 计算器面板 */}
          <div className="bg-black/60 backdrop-blur-sm rounded-lg p-4 max-w-md mx-auto">
            <input
              type="text"
              value={calcDisplay}
              readOnly
              className="w-full bg-gray-800 text-white text-xl p-3 rounded mb-3 text-right font-mono"
            />
            
            <div className="grid grid-cols-4 gap-2">
              {['←', '(', ')', '÷'].map(btn => (
                <button
                  key={btn}
                  onClick={() => handleCalculatorButton(btn)}
                  className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded font-bold"
                  disabled={!isMyTurn}
                >
                  {btn}
                </button>
              ))}
              {['7', '8', '9', '×'].map(btn => (
                <button
                  key={btn}
                  onClick={() => handleCalculatorButton(btn)}
                  className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded font-bold"
                  disabled={!isMyTurn}
                >
                  {btn}
                </button>
              ))}
              {['4', '5', '6', '-'].map(btn => (
                <button
                  key={btn}
                  onClick={() => handleCalculatorButton(btn)}
                  className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded font-bold"
                  disabled={!isMyTurn}
                >
                  {btn}
                </button>
              ))}
              {['1', '2', '3', '+'].map(btn => (
                <button
                  key={btn}
                  onClick={() => handleCalculatorButton(btn)}
                  className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded font-bold"
                  disabled={!isMyTurn}
                >
                  {btn}
                </button>
              ))}
            </div>

            {/* 操作按钮 */}
            <div className="flex space-x-2 mt-3">
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length === 0}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white py-3 rounded font-bold"
              >
                提交答案
              </button>
              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white py-3 rounded font-bold"
              >
                跳过
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}