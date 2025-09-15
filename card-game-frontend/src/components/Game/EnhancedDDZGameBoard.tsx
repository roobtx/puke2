'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface EnhancedDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function EnhancedDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: EnhancedDDZGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [selectedTargets, setSelectedTargets] = useState<TargetCard[]>([])
  const [currentOperation, setCurrentOperation] = useState<string>('')

  const currentPlayer = gameState.players?.find(p => p.userId.toString() === currentUserId.toString())
  const otherPlayers = gameState.players?.filter(p => p.userId.toString() !== currentUserId.toString()) || []
  const isMyTurn = gameState.currentPlayerId?.toString() === currentUserId.toString()
  const targets = gameState.targetsOnTable || []

  // 头像映射
  const avatarImages = [
    '/avatar1.jpg', // 骑士少女 (粉色)
    '/avatar2.jpg', // 魔法师男孩 (蓝色) 
    '/avatar3.jpg', // 小龙 (绿色)
    '/avatar4.jpg'  // 探险家女孩 (棕色)
  ]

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

      {/* 前景装饰层 - 石栏杆和地面 */}
      <div className="absolute inset-0 z-5">
        {/* 石质地面 */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-stone-400 via-stone-300 to-transparent opacity-70"
          style={{
            backgroundImage: `
              linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px),
              linear-gradient(0deg, rgba(0,0,0,0.1) 1px, transparent 1px)
            `,
            backgroundSize: '80px 60px'
          }}
        />
        
        {/* 左侧石栏杆 */}
        <div 
          className="absolute bottom-32 left-0 w-1/3 h-16 bg-gradient-to-r from-stone-300 to-stone-200 shadow-xl z-10"
          style={{
            transform: 'perspective(600px) rotateY(15deg)',
            backgroundImage: `
              repeating-linear-gradient(90deg, 
                rgba(255,255,255,0.4) 0px, 
                rgba(255,255,255,0.4) 2px, 
                transparent 2px, 
                transparent 20px,
                rgba(0,0,0,0.2) 20px,
                rgba(0,0,0,0.2) 22px
              )
            `
          }}
        >
          {/* 栏杆柱子 */}
          {[...Array(6)].map((_, i) => (
            <div 
              key={i}
              className="absolute top-0 w-4 h-full bg-stone-400 shadow-sm"
              style={{ left: `${10 + i * 30}px` }}
            />
          ))}
        </div>
        
        {/* 右侧石栏杆 */}
        <div 
          className="absolute bottom-32 right-0 w-1/3 h-16 bg-gradient-to-l from-stone-300 to-stone-200 shadow-xl z-10"
          style={{
            transform: 'perspective(600px) rotateY(-15deg)',
            backgroundImage: `
              repeating-linear-gradient(-90deg, 
                rgba(255,255,255,0.4) 0px, 
                rgba(255,255,255,0.4) 2px, 
                transparent 2px, 
                transparent 20px,
                rgba(0,0,0,0.2) 20px,
                rgba(0,0,0,0.2) 22px
              )
            `
          }}
        >
          {/* 栏杆柱子 */}
          {[...Array(6)].map((_, i) => (
            <div 
              key={i}
              className="absolute top-0 w-4 h-full bg-stone-400 shadow-sm"
              style={{ right: `${10 + i * 30}px` }}
            />
          ))}
        </div>
      </div>

      {/* 游戏界面容器 */}
      <div className="relative w-full h-full flex flex-col z-10">
        
        {/* 顶部状态栏 */}
        <div className="h-16 flex items-center justify-center">
          <div className="bg-black/60 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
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

        {/* 主游戏区域 */}
        <div className="flex-1 relative flex items-center justify-center">
          
          {/* 左侧玩家区域 - 使用真实卡通头像 */}
          {otherPlayers[0] && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 z-30">
              {/* 玩家头像 - 放大版本 */}
              <div className="relative">
                <div 
                  className="w-28 h-28 rounded-2xl shadow-2xl overflow-hidden border-4 border-white"
                  style={{
                    backgroundImage: `url(${avatarImages[0]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full whitespace-nowrap">
                  {otherPlayers[0].nickname}
                </div>
              </div>
              
              {/* 手牌扇形展示 */}
              <div className="absolute -right-4 top-6">
                <div className="relative w-16 h-20">
                  {[...Array(3)].map((_, i) => (
                    <div 
                      key={i}
                      className="absolute w-6 h-10 bg-blue-600 border border-white rounded shadow-md"
                      style={{
                        transform: `rotate(${-15 + i * 8}deg)`,
                        transformOrigin: 'bottom center',
                        left: `${i * 2}px`,
                        bottom: '0'
                      }}
                    />
                  ))}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[0].userId.toString() && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-3 py-1 rounded-full text-sm animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 右侧玩家区域 - 使用真实卡通头像 */}
          {otherPlayers[1] && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-30">
              {/* 玩家头像 - 放大版本 */}
              <div className="relative">
                <div 
                  className="w-28 h-28 rounded-2xl shadow-2xl overflow-hidden border-4 border-white"
                  style={{
                    backgroundImage: `url(${avatarImages[1]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full whitespace-nowrap">
                  {otherPlayers[1].nickname}
                </div>
              </div>
              
              {/* 手牌扇形展示 */}
              <div className="absolute -left-4 top-6">
                <div className="relative w-16 h-20">
                  {[...Array(3)].map((_, i) => (
                    <div 
                      key={i}
                      className="absolute w-6 h-10 bg-blue-600 border border-white rounded shadow-md"
                      style={{
                        transform: `rotate(${15 - i * 8}deg)`,
                        transformOrigin: 'bottom center',
                        right: `${i * 2}px`,
                        bottom: '0'
                      }}
                    />
                  ))}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[1].userId.toString() && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-3 py-1 rounded-full text-sm animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 对面玩家（可选第3个玩家） */}
          {otherPlayers[2] && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
              <div className="relative">
                <div 
                  className="w-20 h-20 rounded-xl shadow-xl overflow-hidden border-3 border-white"
                  style={{
                    backgroundImage: `url(${avatarImages[2]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  {otherPlayers[2].nickname}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[2].userId.toString() && (
                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-1 rounded-full text-xs animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 中央绿色桌面 */}
          <div className="relative z-20">
            <div 
              className="relative shadow-2xl"
              style={{
                width: '520px',
                height: '400px',
                background: 'linear-gradient(145deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
                borderRadius: '20px',
                border: '8px solid #92400e',
                boxShadow: '0 20px 50px rgba(0,0,0,0.4), inset 0 0 20px rgba(255,255,255,0.1)',
                transform: 'perspective(1000px) rotateX(45deg)'
              }}
            >
              {/* 桌面光泽效果 */}
              <div 
                className="absolute inset-3 rounded-full opacity-30"
                style={{
                  background: 'radial-gradient(ellipse at center top, rgba(255,255,255,0.4) 0%, transparent 60%)'
                }}
              />
              
              {/* 目标牌区域 */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex space-x-5" style={{ transform: 'rotateX(-45deg) scale(1.2)' }}>
                  {targets.slice(0, 4).map((card, index) => (
                    <motion.div
                      key={card.id}
                      initial={{ scale: 0, y: -50 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ delay: index * 0.1, type: 'spring', stiffness: 200 }}
                      className={`cursor-pointer transform transition-all hover:scale-110 hover:-translate-y-2 ${
                        selectedTargets.some(t => t.id === card.id) 
                          ? 'ring-3 ring-yellow-400 scale-110 -translate-y-1' 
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
        <div className="h-56 bg-gradient-to-t from-black/90 via-black/70 to-transparent relative z-40">
          <div className="h-full p-4 flex flex-col">
            
            {/* 当前玩家信息 - 使用第4个头像 */}
            <div className="flex justify-center mb-3">
              <div className="bg-purple-600/90 text-white px-4 py-2 rounded-lg flex items-center space-x-3 backdrop-blur-sm">
                <div 
                  className="w-10 h-10 rounded-full overflow-hidden border-2 border-white"
                  style={{
                    backgroundImage: `url(${avatarImages[3]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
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
                      y: selectedCards.some(c => c.id === card.id) ? -15 : 0,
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