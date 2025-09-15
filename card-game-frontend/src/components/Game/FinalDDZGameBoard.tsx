'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface FinalDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function FinalDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: FinalDDZGameBoardProps) {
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
      
      {/* 真实的上海天际线远景背景 */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: 'url(/shanghai-skyline.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />

      {/* 前景层 - 模仿ddz-baibeijing的白色石栏杆和石板地面 */}
      <div className="absolute inset-0 z-5">
        {/* 石板地面 - 仿ddz-baibeijing样式 */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-32"
          style={{
            background: `
              linear-gradient(to top, 
                rgba(220, 220, 220, 0.9) 0%,
                rgba(240, 240, 240, 0.7) 50%,
                transparent 100%
              )
            `,
            backgroundImage: `
              repeating-linear-gradient(90deg, 
                rgba(0, 0, 0, 0.05) 0px, 
                rgba(0, 0, 0, 0.05) 1px, 
                transparent 1px, 
                transparent 60px
              ),
              repeating-linear-gradient(0deg, 
                rgba(0, 0, 0, 0.05) 0px, 
                rgba(0, 0, 0, 0.05) 1px, 
                transparent 1px, 
                transparent 40px
              )
            `
          }}
        />
        
        {/* 左侧白色石栏杆 - 仿ddz-baibeijing样式 */}
        <div 
          className="absolute bottom-20 left-4 w-80 h-12"
          style={{
            background: 'linear-gradient(to right, rgba(240, 240, 240, 0.95), rgba(220, 220, 220, 0.9))',
            border: '2px solid rgba(200, 200, 200, 0.8)',
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            transform: 'perspective(600px) rotateY(15deg)'
          }}
        >
          {/* 栏杆顶部装饰 */}
          <div 
            className="absolute top-0 left-0 right-0 h-2"
            style={{
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '4px 4px 0 0'
            }}
          />
          
          {/* 栏杆立柱 */}
          {[...Array(8)].map((_, i) => (
            <div 
              key={i}
              className="absolute top-0 w-3 h-full"
              style={{ 
                left: `${8 + i * 28}px`,
                background: 'rgba(230, 230, 230, 0.9)',
                borderRadius: '2px',
                boxShadow: 'inset 0 0 3px rgba(0, 0, 0, 0.1)'
              }}
            />
          ))}
        </div>
        
        {/* 右侧白色石栏杆 - 仿ddz-baibeijing样式 */}
        <div 
          className="absolute bottom-20 right-4 w-80 h-12"
          style={{
            background: 'linear-gradient(to left, rgba(240, 240, 240, 0.95), rgba(220, 220, 220, 0.9))',
            border: '2px solid rgba(200, 200, 200, 0.8)',
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            transform: 'perspective(600px) rotateY(-15deg)'
          }}
        >
          {/* 栏杆顶部装饰 */}
          <div 
            className="absolute top-0 left-0 right-0 h-2"
            style={{
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '4px 4px 0 0'
            }}
          />
          
          {/* 栏杆立柱 */}
          {[...Array(8)].map((_, i) => (
            <div 
              key={i}
              className="absolute top-0 w-3 h-full"
              style={{ 
                right: `${8 + i * 28}px`,
                background: 'rgba(230, 230, 230, 0.9)',
                borderRadius: '2px',
                boxShadow: 'inset 0 0 3px rgba(0, 0, 0, 0.1)'
              }}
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
            <div className="absolute left-6 top-1/2 -translate-y-1/2 z-30">
              {/* 玩家头像 - 更大更突出 */}
              <div className="relative">
                <div 
                  className="w-32 h-32 rounded-2xl shadow-2xl overflow-hidden border-4 border-white bg-white"
                  style={{
                    backgroundImage: `url(${avatarImages[0]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/70 text-white text-sm px-3 py-1 rounded-full whitespace-nowrap font-bold">
                  {otherPlayers[0].nickname}
                </div>
              </div>
              
              {/* 手牌扇形展示 */}
              <div className="absolute -right-6 top-8">
                <div className="relative w-20 h-24">
                  {[...Array(4)].map((_, i) => (
                    <div 
                      key={i}
                      className="absolute w-7 h-11 bg-blue-600 border border-white rounded shadow-lg"
                      style={{
                        transform: `rotate(${-20 + i * 10}deg)`,
                        transformOrigin: 'bottom center',
                        left: `${i * 3}px`,
                        bottom: '0'
                      }}
                    />
                  ))}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[0].userId.toString() && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-4 py-2 rounded-full text-sm animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 右侧玩家区域 - 使用真实卡通头像 */}
          {otherPlayers[1] && (
            <div className="absolute right-6 top-1/2 -translate-y-1/2 z-30">
              {/* 玩家头像 - 更大更突出 */}
              <div className="relative">
                <div 
                  className="w-32 h-32 rounded-2xl shadow-2xl overflow-hidden border-4 border-white bg-white"
                  style={{
                    backgroundImage: `url(${avatarImages[1]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/70 text-white text-sm px-3 py-1 rounded-full whitespace-nowrap font-bold">
                  {otherPlayers[1].nickname}
                </div>
              </div>
              
              {/* 手牌扇形展示 */}
              <div className="absolute -left-6 top-8">
                <div className="relative w-20 h-24">
                  {[...Array(4)].map((_, i) => (
                    <div 
                      key={i}
                      className="absolute w-7 h-11 bg-blue-600 border border-white rounded shadow-lg"
                      style={{
                        transform: `rotate(${20 - i * 10}deg)`,
                        transformOrigin: 'bottom center',
                        right: `${i * 3}px`,
                        bottom: '0'
                      }}
                    />
                  ))}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[1].userId.toString() && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-4 py-2 rounded-full text-sm animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 对面玩家（第3个玩家） */}
          {otherPlayers[2] && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 z-30">
              <div className="relative">
                <div 
                  className="w-24 h-24 rounded-xl shadow-xl overflow-hidden border-3 border-white bg-white"
                  style={{
                    backgroundImage: `url(${avatarImages[2]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/70 text-white text-sm px-2 py-1 rounded whitespace-nowrap font-bold">
                  {otherPlayers[2].nickname}
                </div>
              </div>
              
              {/* 回合指示 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[2].userId.toString() && (
                <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-3 py-1 rounded-full text-sm animate-pulse font-bold">
                  思考中...
                </div>
              )}
            </div>
          )}

          {/* 中央方形桌面 - 正确的45度俯视透视 */}
          <div className="relative z-20">
            <div 
              className="relative shadow-2xl"
              style={{
                width: '560px',
                height: '420px',
                background: 'linear-gradient(145deg, #f4e4bc 0%, #e6d5a8 50%, #d4c494 100%)',
                borderRadius: '24px',
                border: '12px solid #8b4513',
                boxShadow: '0 25px 60px rgba(0,0,0,0.4), inset 0 0 30px rgba(139,69,19,0.2)',
                transform: 'perspective(1200px) rotateX(45deg)'
              }}
            >
              {/* 桌面木纹纹理 */}
              <div 
                className="absolute inset-4 rounded-2xl opacity-20"
                style={{
                  backgroundImage: `
                    repeating-linear-gradient(90deg, 
                      transparent, transparent 12px, 
                      rgba(139,69,19,0.3) 12px, rgba(139,69,19,0.3) 16px
                    ),
                    repeating-linear-gradient(0deg, 
                      transparent, transparent 100px, 
                      rgba(139,69,19,0.1) 100px, rgba(139,69,19,0.1) 104px
                    )
                  `
                }}
              />
              
              {/* 桌面光泽效果 */}
              <div 
                className="absolute inset-4 rounded-2xl opacity-30"
                style={{
                  background: 'radial-gradient(ellipse at center top, rgba(255,255,255,0.4) 0%, transparent 70%)'
                }}
              />
              
              {/* 目标牌区域 */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex space-x-6" style={{ transform: 'rotateX(-45deg) scale(1.25)' }}>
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
              <div className="bg-purple-600/90 text-white px-5 py-2 rounded-xl flex items-center space-x-4 backdrop-blur-sm">
                <div 
                  className="w-12 h-12 rounded-full overflow-hidden border-2 border-white bg-white"
                  style={{
                    backgroundImage: `url(${avatarImages[3]})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                />
                <div className="text-sm">
                  <div className="font-bold text-base">{currentPlayer?.nickname || '玩家'}</div>
                  <div className="text-sm opacity-90">分数: {currentPlayer?.score || 0}</div>
                </div>
                {isMyTurn && (
                  <div className="bg-yellow-400 text-black px-4 py-1 rounded-full text-sm font-bold animate-pulse">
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
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ 
                      y: selectedCards.some(c => c.id === card.id) ? -20 : 0,
                      opacity: 1,
                      scale: selectedCards.some(c => c.id === card.id) ? 1.1 : 1
                    }}
                    transition={{ delay: index * 0.05, type: 'spring', stiffness: 300 }}
                    className={`cursor-pointer transform transition-all hover:scale-105 hover:-translate-y-3 ${
                      selectedCards.some(c => c.id === card.id) 
                        ? 'ring-3 ring-blue-400 shadow-2xl' 
                        : 'shadow-lg'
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
                  <div className="text-white text-center py-6">
                    <div className="text-xl">等待发牌...</div>
                  </div>
                )}
              </div>
            </div>

            {/* 底部操作栏 */}
            <div className="flex justify-center items-center space-x-4">
              {/* 运算符按钮 */}
              <div className="flex space-x-2">
                {['+', '-', '×', '÷'].map(op => (
                  <button
                    key={op}
                    onClick={() => handleCalculatorButton(op)}
                    disabled={!isMyTurn || selectedCards.length < 2}
                    className={`w-12 h-12 rounded-xl text-xl font-bold transition-all ${
                      currentOperation === op 
                        ? 'bg-blue-500 text-white scale-110 shadow-lg' 
                        : 'bg-gray-600/80 text-white hover:bg-gray-500/80'
                    } disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm`}
                  >
                    {op}
                  </button>
                ))}
              </div>
              
              {/* 表达式显示 */}
              <div className="bg-gray-700/80 text-white px-5 py-3 rounded-xl text-base min-w-32 text-center font-mono backdrop-blur-sm">
                {selectedCards.length > 0 
                  ? selectedCards.map(c => c.is_king ? 'K' : c.value).join(` ${currentOperation || '?'} `)
                  : '选择手牌'
                }
              </div>
              
              {/* 操作按钮 */}
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation}
                className="bg-green-500/90 hover:bg-green-600/90 disabled:bg-gray-500/50 text-white px-7 py-3 rounded-xl text-base font-bold transition-all backdrop-blur-sm"
              >
                提交
              </button>
              
              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="bg-red-500/90 hover:bg-red-600/90 disabled:bg-gray-500/50 text-white px-7 py-3 rounded-xl text-base font-bold transition-all backdrop-blur-sm"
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