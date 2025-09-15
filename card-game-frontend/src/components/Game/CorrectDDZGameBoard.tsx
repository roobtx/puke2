'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface CorrectDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function CorrectDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: CorrectDDZGameBoardProps) {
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
    <div className="relative w-full h-screen overflow-hidden bg-sky-200">
      
      {/* 层次1: 背景 - 城市天际线 */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: 'url(/background-beijing.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 30%',
          backgroundRepeat: 'no-repeat'
        }}
      />

      {/* 层次2: 游戏主区域 */}
      <div className="relative w-full h-full flex flex-col">
        
        {/* 顶部信息栏 */}
        <div className="h-12 flex items-center justify-center">
          <div className="bg-black/60 text-white px-6 py-1 rounded-full text-sm">
            回合 {gameState.currentRound || 1}
          </div>
        </div>

        {/* 游戏桌面区域 */}
        <div className="flex-1 relative">
          
          {/* 左侧玩家 - 完整形象 */}
          {otherPlayers[0] && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20">
              {/* 玩家信息 */}
              <div className="bg-black/60 text-white px-3 py-1 rounded-lg mb-2 text-xs text-center">
                <div className="font-bold">{otherPlayers[0].nickname}</div>
                <div>分数: {otherPlayers[0].score || 0}</div>
              </div>
              
              {/* 卡通形象 - 更大更完整 */}
              <div className="relative">
                <div className="w-32 h-40 bg-gradient-to-b from-pink-400 to-pink-500 rounded-t-full rounded-b-3xl shadow-xl overflow-hidden">
                  {/* 头部 */}
                  <div className="w-20 h-20 bg-pink-200 rounded-full mx-auto mt-2 flex items-center justify-center">
                    <span className="text-4xl">👩</span>
                  </div>
                  {/* 身体 */}
                  <div className="h-20 bg-pink-400"></div>
                </div>
                
                {/* 手牌扇形展示 */}
                <div className="absolute -right-2 bottom-4">
                  <div className="relative w-16 h-20">
                    {[...Array(5)].map((_, i) => (
                      <div 
                        key={i}
                        className="absolute w-8 h-12 bg-blue-600 border border-white rounded shadow-md"
                        style={{
                          transform: `rotate(${-10 + i * 5}deg)`,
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
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-0.5 rounded-full text-xs animate-pulse">
                    思考中...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 右侧玩家 - 完整形象 */}
          {otherPlayers[1] && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20">
              {/* 玩家信息 */}
              <div className="bg-black/60 text-white px-3 py-1 rounded-lg mb-2 text-xs text-center">
                <div className="font-bold">{otherPlayers[1].nickname}</div>
                <div>分数: {otherPlayers[1].score || 0}</div>
              </div>
              
              {/* 卡通形象 - 更大更完整 */}
              <div className="relative">
                <div className="w-32 h-40 bg-gradient-to-b from-blue-400 to-blue-500 rounded-t-full rounded-b-3xl shadow-xl overflow-hidden">
                  {/* 头部 */}
                  <div className="w-20 h-20 bg-blue-200 rounded-full mx-auto mt-2 flex items-center justify-center">
                    <span className="text-4xl">👨</span>
                  </div>
                  {/* 身体 */}
                  <div className="h-20 bg-blue-400"></div>
                </div>
                
                {/* 手牌扇形展示 */}
                <div className="absolute -left-2 bottom-4">
                  <div className="relative w-16 h-20">
                    {[...Array(5)].map((_, i) => (
                      <div 
                        key={i}
                        className="absolute w-8 h-12 bg-blue-600 border border-white rounded shadow-md"
                        style={{
                          transform: `rotate(${10 - i * 5}deg)`,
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
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-0.5 rounded-full text-xs animate-pulse">
                    思考中...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 对面玩家（可选） */}
          {otherPlayers[2] && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
              <div className="bg-black/60 text-white px-3 py-1 rounded-lg text-xs text-center">
                <div className="font-bold">{otherPlayers[2].nickname}</div>
                <div>分数: {otherPlayers[2].score || 0}</div>
              </div>
              
              <div className="w-16 h-20 bg-gradient-to-b from-green-400 to-green-500 rounded-t-full rounded-b-2xl shadow-lg mx-auto mt-1 flex items-center justify-center">
                <span className="text-2xl">👦</span>
              </div>
            </div>
          )}

          {/* 中央椭圆形桌面 */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            {/* 椭圆形桌子 - 平视角度 */}
            <div 
              className="relative"
              style={{
                width: '600px',
                height: '320px',
                background: 'linear-gradient(180deg, #f4e4bc 0%, #e6d5a8 50%, #d4c494 100%)',
                borderRadius: '50%',
                border: '12px solid #8b4513',
                boxShadow: '0 10px 40px rgba(0,0,0,0.3), inset 0 0 40px rgba(139,69,19,0.2)',
                transform: 'perspective(800px) rotateX(15deg)'
              }}
            >
              {/* 木纹效果 */}
              <div 
                className="absolute inset-4 rounded-full opacity-20"
                style={{
                  backgroundImage: `
                    repeating-linear-gradient(90deg, transparent, transparent 10px, rgba(139,69,19,0.3) 10px, rgba(139,69,19,0.3) 14px),
                    repeating-linear-gradient(0deg, transparent, transparent 80px, rgba(139,69,19,0.1) 80px, rgba(139,69,19,0.1) 82px)
                  `
                }}
              />
              
              {/* 目标牌区域 */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex space-x-4" style={{ transform: 'rotateX(-15deg) scale(1.1)' }}>
                  {targets.slice(0, 4).map((card, index) => (
                    <motion.div
                      key={card.id}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className={`cursor-pointer transform transition-all hover:scale-110 ${
                        selectedTargets.some(t => t.id === card.id) 
                          ? 'ring-2 ring-yellow-400 scale-110' 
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

          {/* 前景装饰 - 石栏杆 */}
          <div className="absolute bottom-0 left-0 w-1/3 h-16 bg-gradient-to-r from-gray-300 to-transparent opacity-60 z-5" />
          <div className="absolute bottom-0 right-0 w-1/3 h-16 bg-gradient-to-l from-gray-300 to-transparent opacity-60 z-5" />
        </div>

        {/* 底部操作区域 */}
        <div className="h-48 bg-gradient-to-t from-black/90 to-black/60 relative z-30">
          <div className="h-full p-3 flex flex-col">
            
            {/* 玩家信息 */}
            <div className="flex justify-center mb-2">
              <div className="bg-purple-600/90 text-white px-4 py-1.5 rounded-lg flex items-center space-x-3">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-purple-600 font-bold text-sm">
                  {currentPlayer?.nickname?.charAt(0) || 'P'}
                </div>
                <div className="text-sm">
                  <div className="font-bold">{currentPlayer?.nickname || '玩家'}</div>
                  <div className="text-xs">分数: {currentPlayer?.score || 0}</div>
                </div>
                {isMyTurn && (
                  <div className="bg-yellow-400 text-black px-2 py-0.5 rounded text-xs font-bold animate-pulse">
                    你的回合
                  </div>
                )}
              </div>
            </div>

            {/* 手牌区域 */}
            <div className="flex-1 flex items-center justify-center mb-2">
              <div className="flex space-x-2">
                {currentPlayer?.handCards?.slice(0, 8).map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ 
                      y: selectedCards.some(c => c.id === card.id) ? -10 : 0,
                      opacity: 1 
                    }}
                    transition={{ delay: index * 0.05 }}
                    className={`cursor-pointer transform transition-all hover:scale-105 ${
                      selectedCards.some(c => c.id === card.id) 
                        ? 'ring-2 ring-blue-400 -translate-y-2' 
                        : ''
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
                )) || <div className="text-white">等待发牌...</div>}
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex justify-center items-center space-x-2">
              {/* 运算符 */}
              {['+', '-', '×', '÷'].map(op => (
                <button
                  key={op}
                  onClick={() => handleCalculatorButton(op)}
                  disabled={!isMyTurn}
                  className={`w-10 h-10 rounded text-lg font-bold ${
                    currentOperation === op 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-gray-600 text-white hover:bg-gray-500'
                  } disabled:opacity-50`}
                >
                  {op}
                </button>
              ))}
              
              {/* 表达式 */}
              <div className="bg-gray-700 text-white px-3 py-2 rounded text-sm min-w-24 text-center">
                {selectedCards.map(c => c.is_king ? 'K' : c.value).join(` ${currentOperation || '?'} `) || '选择牌'}
              </div>
              
              {/* 提交 */}
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation}
                className="bg-green-500 hover:bg-green-600 disabled:bg-gray-500 text-white px-4 py-2 rounded text-sm font-bold"
              >
                提交
              </button>
              
              {/* 跳过 */}
              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="bg-red-500 hover:bg-red-600 disabled:bg-gray-500 text-white px-4 py-2 rounded text-sm font-bold"
              >
                跳过
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 退出按钮 */}
      <button
        onClick={() => window.history.back()}
        className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm z-50"
      >
        离开
      </button>
    </div>
  )
}