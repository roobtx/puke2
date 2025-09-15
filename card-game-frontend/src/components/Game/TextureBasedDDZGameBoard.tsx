'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface TextureBasedDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function TextureBasedDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: TextureBasedDDZGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [selectedTargets, setSelectedTargets] = useState<TargetCard[]>([])
  const [currentOperation, setCurrentOperation] = useState<string>('')

  const currentPlayer = gameState.players?.find(p => p.userId.toString() === currentUserId.toString())
  const otherPlayers = gameState.players?.filter(p => p.userId.toString() !== currentUserId.toString()) || []
  const isMyTurn = gameState.currentPlayerId?.toString() === currentUserId.toString()
  const targets = gameState.targetsOnTable || []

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

  const handleCardSelect = (card: ToolCard) => {
    // 根据guize9.md规则：玩家需要利用所有玩家的工具牌进行计算
    // 只有在用户回合时才能选择任何工具牌（包括其他玩家的）
    if (!isMyTurn) return
    const isSelected = selectedCards.some(c => c.id === card.id)
    if (isSelected) {
      setSelectedCards(selectedCards.filter(c => c.id !== card.id))
    } else {
      if (selectedCards.length < 2) {
        setSelectedCards([...selectedCards, card])
      }
    }
  }

  const handleTargetSelect = (target: TargetCard) => {
    if (!isMyTurn) return
    setSelectedTargets([target])
  }

  const handleCalculatorButton = (op: string) => {
    if (!isMyTurn) return
    setCurrentOperation(op)
  }

  const handleSubmit = () => {
    if (!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation) {
      return
    }
    const expr = selectedCards.map(c => c.is_king ? 'K' : c.value).join(` ${currentOperation} `)
    onSubmitAnswer(expr, selectedTargets)
    setSelectedCards([])
    setSelectedTargets([])
    setCurrentOperation('')
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      
      {/* 木质背景纹理层 */}
      <div 
        className="absolute inset-0"
        style={{
          background: '#8B4513',
          backgroundImage: `
            radial-gradient(circle at 25% 25%, rgba(139, 69, 19, 0.8) 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, rgba(101, 67, 33, 0.8) 0%, transparent 50%),
            linear-gradient(45deg, rgba(160, 82, 45, 0.3) 25%, transparent 25%, transparent 75%, rgba(160, 82, 45, 0.3) 75%),
            repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(101, 67, 33, 0.2) 8px, rgba(101, 67, 33, 0.2) 12px)
          `,
          backgroundSize: '200px 200px, 200px 200px, 40px 40px, 80px 80px'
        }}
      />

      {/* 游戏界面容器 */}
      <div className="relative w-full h-full flex flex-col">
        
        {/* 顶部状态栏 */}
        <div className="h-16 flex items-center justify-center">
          <div className="bg-black/50 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
            回合 {gameState.currentRound || 1}
          </div>
          
          {/* 退出按钮 */}
          <button
            onClick={() => window.history.back()}
            className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm z-50"
          >
            离开
          </button>
        </div>

        {/* 主游戏区域 - 仿照zuixin.png布局 */}
        <div className="flex-1 relative flex items-center justify-center">
          
          {/* 左侧玩家区域 */}
          {otherPlayers[0] && (
            <div className="absolute left-8 top-1/2 -translate-y-1/2 z-20">
              {/* 玩家头像和信息 */}
              <div className="w-20 h-24 bg-gradient-to-b from-pink-400 to-pink-500 rounded-xl shadow-lg flex flex-col items-center justify-center relative">
                <div className="text-2xl mb-1">👩</div>
                <div className="absolute -bottom-6 bg-black/60 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  {otherPlayers[0].nickname}
                </div>
              </div>
              
              {/* 手牌指示 */}
              <div className="absolute -right-4 top-2 w-8 h-12 bg-blue-600 border border-white rounded shadow-md transform -rotate-12" />
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[0].userId.toString() && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-1 rounded-full text-xs animate-pulse">
                  思考中
                </div>
              )}
            </div>
          )}

          {/* 右侧玩家区域 */}
          {otherPlayers[1] && (
            <div className="absolute right-8 top-1/2 -translate-y-1/2 z-20">
              {/* 玩家头像和信息 */}
              <div className="w-20 h-24 bg-gradient-to-b from-blue-400 to-blue-500 rounded-xl shadow-lg flex flex-col items-center justify-center relative">
                <div className="text-2xl mb-1">👨</div>
                <div className="absolute -bottom-6 bg-black/60 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  {otherPlayers[1].nickname}
                </div>
              </div>
              
              {/* 手牌指示 */}
              <div className="absolute -left-4 top-2 w-8 h-12 bg-blue-600 border border-white rounded shadow-md transform rotate-12" />
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[1].userId.toString() && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-1 rounded-full text-xs animate-pulse">
                  思考中
                </div>
              )}
            </div>
          )}

          {/* 对面玩家 */}
          {otherPlayers[2] && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20">
              <div className="w-16 h-20 bg-gradient-to-b from-green-400 to-green-500 rounded-xl shadow-lg flex flex-col items-center justify-center relative">
                <div className="text-xl">👦</div>
                <div className="absolute -bottom-6 bg-black/60 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  {otherPlayers[2].nickname}
                </div>
              </div>
            </div>
          )}

          {/* 中央绿色桌面 - 基于zuixin.png */}
          <div className="relative z-10">
            {/* 绿色桌面背景 */}
            <div 
              className="relative shadow-2xl"
              style={{
                width: '480px',
                height: '280px',
                background: 'linear-gradient(145deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
                borderRadius: '50px',
                border: '6px solid #92400e',
                boxShadow: '0 20px 50px rgba(0,0,0,0.4), inset 0 0 20px rgba(255,255,255,0.1)',
                transform: 'perspective(800px) rotateX(8deg)'
              }}
            >
              {/* 桌面光泽效果 */}
              <div 
                className="absolute inset-2 rounded-full opacity-30"
                style={{
                  background: 'radial-gradient(ellipse at center top, rgba(255,255,255,0.4) 0%, transparent 60%)'
                }}
              />
              
              {/* 目标牌区域 */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex space-x-4" style={{ transform: 'rotateX(-8deg) scale(1.1)' }}>
                  {targets.slice(0, 4).map((card, index) => (
                    <motion.div
                      key={card.id}
                      initial={{ scale: 0, y: -50 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ delay: index * 0.1, type: 'spring', stiffness: 200 }}
                      className={`cursor-pointer transform transition-all hover:scale-110 hover:-translate-y-2 ${
                        selectedTargets.some(t => t.id === card.id) 
                          ? 'ring-2 ring-yellow-400 scale-110 -translate-y-1' 
                          : ''
                      }`}
                      onClick={() => handleTargetSelect(convertTargetCard(card))}
                    >
                      <TargetCardComponent
                        card={convertTargetCard(card)}
                        isSelected={selectedTargets.some(t => t.id === card.id)}
                        size="md"
                      />
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底部操作区域 */}
        <div className="h-52 bg-gradient-to-t from-black/80 via-black/60 to-transparent relative z-30">
          <div className="h-full p-4 flex flex-col">
            
            {/* 当前玩家信息 */}
            <div className="flex justify-center mb-3">
              <div className="bg-purple-600/90 text-white px-4 py-2 rounded-lg flex items-center space-x-3 backdrop-blur-sm">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-purple-600 font-bold text-sm">
                  {currentPlayer?.nickname?.charAt(0) || 'P'}
                </div>
                <div className="text-sm">
                  <div className="font-bold">{currentPlayer?.nickname || '玩家'}</div>
                  <div className="text-xs opacity-90">分数: {currentPlayer?.score || 0}</div>
                </div>
                {isMyTurn && (
                  <div className="bg-yellow-400 text-black px-3 py-1 rounded-full text-xs font-bold animate-pulse">
                    你的回合
                  </div>
                )}
              </div>
            </div>

            {/* 手牌区域 */}
            <div className="flex-1 flex items-center justify-center mb-3">
              <div className="flex space-x-2 max-w-full overflow-x-auto">
                {currentPlayer?.handCards?.slice(0, 8).map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ y: 60, opacity: 0 }}
                    animate={{ 
                      y: selectedCards.some(c => c.id === card.id) ? -12 : 0,
                      opacity: 1,
                      scale: selectedCards.some(c => c.id === card.id) ? 1.05 : 1
                    }}
                    transition={{ delay: index * 0.05, type: 'spring', stiffness: 300 }}
                    className={`cursor-pointer transform transition-all hover:scale-105 hover:-translate-y-2 ${
                      selectedCards.some(c => c.id === card.id) 
                        ? 'ring-2 ring-blue-400 shadow-lg' 
                        : 'shadow-md'
                    } `}
                    onClick={() => handleCardSelect(convertToolCard(card))}
                  >
                    <ToolCardComponent
                      card={convertToolCard(card)}
                      isSelected={selectedCards.some(c => c.id === card.id)}
                      isDisabled={false} // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌
                      size="sm"
                    />
                  </motion.div>
                )) || (
                  <div className="text-white text-center py-4">
                    <div className="text-lg">等待发牌...</div>
                  </div>
                )}
              </div>
            </div>

            {/* 底部操作栏 */}
            <div className="flex justify-center items-center space-x-3">
              {/* 运算符按钮 */}
              <div className="flex space-x-1">
                {['+', '-', '×', '÷'].map(op => (
                  <button
                    key={op}
                    onClick={() => handleCalculatorButton(op)}
                    disabled={!isMyTurn || selectedCards.length < 2}
                    className={`w-10 h-10 rounded-lg text-lg font-bold transition-all ${
                      currentOperation === op 
                        ? 'bg-blue-500 text-white scale-110' 
                        : 'bg-gray-600/80 text-white hover:bg-gray-500/80'
                    } disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm`}
                  >
                    {op}
                  </button>
                ))}
              </div>
              
              {/* 表达式显示 */}
              <div className="bg-gray-700/80 text-white px-4 py-2 rounded-lg text-sm min-w-28 text-center font-mono backdrop-blur-sm">
                {selectedCards.length > 0 
                  ? selectedCards.map(c => c.is_king ? 'K' : c.value).join(` ${currentOperation || '?'} `)
                  : '选择手牌'
                }
              </div>
              
              {/* 操作按钮 */}
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation}
                className="bg-green-500/90 hover:bg-green-600/90 disabled:bg-gray-500/50 text-white px-6 py-2 rounded-lg text-sm font-bold transition-all backdrop-blur-sm"
              >
                提交
              </button>
              
              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="bg-red-500/90 hover:bg-red-600/90 disabled:bg-gray-500/50 text-white px-6 py-2 rounded-lg text-sm font-bold transition-all backdrop-blur-sm"
              >
                跳过
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}