'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'

interface AuthenticDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function AuthenticDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: AuthenticDDZGameBoardProps) {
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

  // 选择手牌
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

  // 选择目标牌
  const handleTargetSelect = (target: TargetCard) => {
    if (!isMyTurn) return
    setSelectedTargets([target])
  }

  // 计算器按钮
  const handleCalculatorButton = (op: string) => {
    if (!isMyTurn) return
    setCurrentOperation(op)
  }

  // 提交答案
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
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* 背景 - 城市天际线 */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: 'url(/background-beijing.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />

      {/* 底部石质地面 */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-stone-300 opacity-80" />
      
      {/* 左侧石栏杆 */}
      <div className="absolute bottom-16 left-0 w-80 h-8 bg-stone-200 opacity-90" />
      
      {/* 右侧石栏杆 */}
      <div className="absolute bottom-16 right-0 w-80 h-8 bg-stone-200 opacity-90" />

      {/* 游戏区域 */}
      <div className="relative w-full h-full">
        
        {/* 顶部回合信息 */}
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-50 text-white px-4 py-2 rounded-full z-50">
          回合 {gameState.currentRound || 1}
        </div>

        {/* 左侧玩家 */}
        {otherPlayers[0] && (
          <div className="absolute left-8 top-1/2 transform -translate-y-1/2">
            <div className="bg-black bg-opacity-50 text-white px-2 py-1 rounded mb-2 text-center text-sm">
              <div>{otherPlayers[0].nickname}</div>
              <div>分数: {otherPlayers[0].score || 0}</div>
            </div>
            <div className="w-20 h-28 bg-pink-400 rounded-lg flex items-center justify-center text-2xl shadow-lg">
              👩
            </div>
          </div>
        )}

        {/* 右侧玩家 */}
        {otherPlayers[1] && (
          <div className="absolute right-8 top-1/2 transform -translate-y-1/2">
            <div className="bg-black bg-opacity-50 text-white px-2 py-1 rounded mb-2 text-center text-sm">
              <div>{otherPlayers[1].nickname}</div>
              <div>分数: {otherPlayers[1].score || 0}</div>
            </div>
            <div className="w-20 h-28 bg-blue-400 rounded-lg flex items-center justify-center text-2xl shadow-lg">
              👨
            </div>
          </div>
        )}

        {/* 对面玩家 */}
        {otherPlayers[2] && (
          <div className="absolute top-8 left-1/2 transform -translate-x-1/2">
            <div className="bg-black bg-opacity-50 text-white px-2 py-1 rounded mb-2 text-center text-sm">
              <div>{otherPlayers[2].nickname}</div>
              <div>分数: {otherPlayers[2].score || 0}</div>
            </div>
            <div className="w-20 h-28 bg-green-400 rounded-lg flex items-center justify-center text-2xl shadow-lg">
              👦
            </div>
          </div>
        )}

        {/* 中央桌面 - 3D透视木桌 */}
        <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div
            className="bg-amber-600 border-8 border-amber-800 shadow-2xl"
            style={{
              width: '600px',
              height: '400px',
              borderRadius: '20px',
              transform: 'perspective(1000px) rotateX(45deg)',
              transformOrigin: 'center center',
              background: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.4), inset 0 0 20px rgba(139,69,19,0.3)'
            }}
          >
            {/* 木纹纹理 */}
            <div 
              className="absolute inset-2 rounded-xl opacity-30"
              style={{
                backgroundImage: `
                  repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(139,69,19,0.4) 8px, rgba(139,69,19,0.4) 12px),
                  repeating-linear-gradient(0deg, transparent, transparent 60px, rgba(139,69,19,0.2) 60px, rgba(139,69,19,0.2) 64px)
                `
              }}
            />
            
            {/* 目标牌 */}
            <div 
              className="absolute inset-0 flex items-center justify-center"
              style={{ transform: 'translateZ(10px)' }}
            >
              <div className="flex space-x-6" style={{ transform: 'rotateX(-45deg)' }}>
                {targets.slice(0, 4).map((card, index) => (
                  <div
                    key={card.id}
                    className={`cursor-pointer transform transition-all hover:scale-105 ${
                      selectedTargets.some(t => t.id === card.id) ? 'ring-2 ring-yellow-400 scale-110' : ''
                    }`}
                    onClick={() => handleTargetSelect(convertTargetCard(card))}
                    style={{ transform: 'scale(1.2)' }}
                  >
                    <TargetCardComponent
                      card={convertTargetCard(card)}
                      isSelected={selectedTargets.some(t => t.id === card.id)}
                      size="md"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 底部玩家区域 */}
        <div className="absolute bottom-0 left-0 right-0">
          <div className="bg-black bg-opacity-80 p-4">
            
            {/* 当前玩家信息 */}
            <div className="flex justify-center mb-3">
              <div className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center space-x-3">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-purple-600 font-bold">
                  {currentPlayer?.nickname?.charAt(0) || 'P'}
                </div>
                <div>
                  <div className="font-bold">{currentPlayer?.nickname || '玩家'}</div>
                  <div className="text-sm">分数: {currentPlayer?.score || 0}</div>
                </div>
                {isMyTurn && <div className="bg-yellow-400 text-black px-2 py-1 rounded text-sm font-bold">你的回合</div>}
              </div>
            </div>

            {/* 手牌 */}
            <div className="flex justify-center mb-3">
              <div className="flex space-x-2">
                {currentPlayer?.handCards?.slice(0, 8).map((card, index) => (
                  <div
                    key={card.id}
                    className={`cursor-pointer transform transition-all hover:scale-105 ${
                      selectedCards.some(c => c.id === card.id) 
                        ? 'ring-2 ring-blue-400 -translate-y-2 scale-110' 
                        : ''
                    } `}
                    onClick={() => handleCardSelect(convertToolCard(card))}
                  >
                    <ToolCardComponent
                      card={convertToolCard(card)}
                      isSelected={selectedCards.some(c => c.id === card.id)}
                      isDisabled={false} // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌
                      size="md"
                    />
                  </div>
                )) || <div className="text-white">等待发牌...</div>}
              </div>
            </div>

            {/* 操作区域 */}
            <div className="flex justify-center items-center space-x-3">
              
              {/* 运算符按钮 */}
              <div className="flex space-x-1">
                {['+', '-', '×', '÷'].map(op => (
                  <button
                    key={op}
                    onClick={() => handleCalculatorButton(op)}
                    disabled={!isMyTurn || selectedCards.length < 2}
                    className={`w-10 h-10 rounded font-bold text-lg ${
                      currentOperation === op 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-600 text-white hover:bg-gray-500'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {op}
                  </button>
                ))}
              </div>

              {/* 表达式显示 */}
              <div className="bg-gray-800 text-white px-4 py-2 rounded min-w-32 text-center">
                {selectedCards.length > 0 
                  ? selectedCards.map(c => c.is_king ? 'K' : c.value).join(` ${currentOperation || '?'} `)
                  : '选择手牌'
                }
              </div>

              {/* 提交和跳过按钮 */}
              <button
                onClick={handleSubmit}
                disabled={!isMyTurn || selectedCards.length < 2 || selectedTargets.length === 0 || !currentOperation}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-6 py-2 rounded font-bold"
              >
                提交
              </button>
              
              <button
                onClick={onPassTurn}
                disabled={!isMyTurn}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-6 py-2 rounded font-bold"
              >
                跳过
              </button>
            </div>
          </div>
        </div>

        {/* 离开游戏按钮 */}
        <button
          onClick={() => window.history.back()}
          className="fixed top-4 right-4 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded shadow-lg font-bold z-50"
        >
          离开游戏
        </button>
      </div>
    </div>
  )
}