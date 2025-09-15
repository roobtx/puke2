'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ToolCard as ToolCardType, TargetCard as TargetCardType, GameState } from '@/types/game'

interface ExpertMobileGameBoardProps {
  gameState: GameState
  onCardSelect: (card: ToolCardType) => void
  onSubmitAnswer: (expression: string) => void
  onStartRound: () => void
  isRoundActive: boolean
  expression: string
  setExpression: (expression: string) => void
}

export default function ExpertMobileGameBoard({ 
  gameState, 
  onCardSelect, 
  onSubmitAnswer,
  onStartRound,
  isRoundActive,
  expression,
  setExpression
}: ExpertMobileGameBoardProps) {
  const [isCalculating, setIsCalculating] = useState(false)
  
  // Create a simple toast notification
  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const colors = {
      success: '#10b981',
      error: '#ef4444', 
      warning: '#f59e0b',
      info: '#3b82f6'
    }

    const toast = document.createElement('div')
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background-color: ${colors[type]};
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 500;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      max-width: 90vw;
      text-align: center;
    `
    toast.textContent = message
    document.body.appendChild(toast)

    setTimeout(() => {
      toast.remove()
    }, 3000)
  }

  const handleCalculatorInput = (value: string) => {
    if (!isRoundActive) {
      showToast('请先开始抢答', 'warning')
      return
    }
    setExpression(expression + value)
  }

  const handleOperatorInput = (operator: string) => {
    if (!isRoundActive) return
    setExpression(expression + ` ${operator} `)
  }

  const handleClear = () => {
    if (!isRoundActive) return
    setExpression('')
  }

  const handleBackspace = () => {
    if (!isRoundActive) return
    setExpression(expression.slice(0, -1))
  }

  const handleSubmit = () => {
    if (!isRoundActive) {
      showToast('请先开始抢答', 'warning')
      return
    }
    if (!expression.trim()) {
      showToast('请输入计算表达式', 'warning')
      return
    }
    setIsCalculating(true)
    onSubmitAnswer(expression)
    setTimeout(() => setIsCalculating(false), 500)
  }

  const insertNumber = (card: ToolCardType) => {
    if (!isRoundActive) return
    
    if (card.is_king) {
      // For king cards in expert mode, we need to quickly decide
      const value = prompt('王牌值 (2-9):')
      if (value && /^[2-9]$/.test(value)) {
        setExpression(expression + value)
      }
    } else {
      setExpression(expression + card.value.toString())
    }
  }

  return (
    <div 
      className="w-full max-w-sm mx-auto bg-cover bg-center bg-no-repeat min-h-screen relative overflow-hidden"
      style={{
        backgroundImage: `
          linear-gradient(135deg, rgba(139, 69, 19, 0.2) 0%, rgba(101, 67, 33, 0.3) 100%),
          repeating-linear-gradient(45deg, rgba(139, 69, 19, 0.1) 0px, transparent 2px, transparent 10px, rgba(139, 69, 19, 0.1) 12px)
        `,
        backgroundColor: '#8B4513'
      }}
    >
      {/* Background Wood Texture */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `
            repeating-linear-gradient(0deg, rgba(101, 67, 33, 0.8) 0px, transparent 1px, transparent 3px, rgba(101, 67, 33, 0.8) 4px),
            repeating-linear-gradient(90deg, rgba(101, 67, 33, 0.6) 0px, transparent 1px, transparent 3px, rgba(101, 67, 33, 0.6) 4px)
          `
        }}
      />

      {/* Header with Timer and Stats */}
      <div className="relative z-10 bg-gradient-to-b from-amber-900/80 to-amber-800/80 backdrop-blur-sm p-4 mb-4">
        <div className="text-center text-white">
          <h1 className="text-2xl font-bold text-amber-200 mb-2">⚡ 高手模式</h1>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="bg-black/30 rounded-lg p-2">
              <div className={`text-2xl font-bold ${
                (gameState.timeRemaining || 0) <= 2 ? 'text-red-400' : 'text-green-400'
              }`}>
                {gameState.timeRemaining || 0}
              </div>
              <div className="text-xs text-gray-300">剩余秒数</div>
            </div>
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-2xl font-bold text-purple-400">{gameState.wonCards.length}</div>
              <div className="text-xs text-gray-300">获得目标牌</div>
            </div>
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-2xl font-bold text-orange-400">{gameState.selectedCards.length}/3</div>
              <div className="text-xs text-gray-300">已选择</div>
            </div>
          </div>
        </div>
      </div>

      {/* Game Table - 3D Square Wooden Table */}
      <div className="relative z-10 mx-4 mb-4" style={{
        perspective: '1000px',
        perspectiveOrigin: 'center center'
      }}>
        <div 
          className="relative bg-gradient-to-br from-amber-700 to-amber-900 rounded-xl shadow-2xl p-6"
          style={{
            transform: 'rotateX(10deg)',
            transformStyle: 'preserve-3d',
            boxShadow: `
              0 0 0 3px rgba(139, 69, 19, 0.8),
              0 8px 32px rgba(0, 0, 0, 0.3),
              inset 0 2px 8px rgba(255, 255, 255, 0.1),
              inset 0 -2px 8px rgba(0, 0, 0, 0.2)
            `
          }}
        >
          {/* Wood grain pattern overlay */}
          <div 
            className="absolute inset-0 rounded-xl opacity-20"
            style={{
              backgroundImage: `
                repeating-linear-gradient(0deg, rgba(101, 67, 33, 0.8) 0px, transparent 1px, transparent 2px, rgba(101, 67, 33, 0.8) 3px),
                repeating-linear-gradient(90deg, rgba(101, 67, 33, 0.6) 0px, transparent 1px, transparent 2px, rgba(101, 67, 33, 0.6) 3px)
              `
            }}
          />

          {/* Target Cards on Table */}
          <div className="mb-6">
            <h3 className="text-white text-center mb-3 font-semibold text-lg">🎯 目标牌</h3>
            <div className="flex justify-center flex-wrap gap-2 max-h-40 overflow-y-auto">
              {gameState.targetCards.slice(0, 8).map((card) => (
                <motion.div
                  key={card.id}
                  className="bg-gradient-to-br from-yellow-200 to-orange-300 rounded-lg shadow-lg flex items-center justify-center border-2 border-yellow-400"
                  style={{ width: '60px', height: '85px' }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <img 
                    src={card.image_path} 
                    alt={`目标牌 ${card.value}`}
                    className="w-full h-full object-cover rounded-md"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentNode as HTMLElement;
                      if (parent) {
                        parent.innerHTML = `<div class="w-full h-full flex items-center justify-center">
                          <div class="text-2xl font-bold text-orange-600">${card.value}</div>
                        </div>`;
                      }
                    }}
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Hand Cards - Flat Tiled Layout */}
          <div className="mb-4">
            <h3 className="text-white text-center mb-3 font-semibold">手牌 ({gameState.selectedCards.length}/3 已选择)</h3>
            <div className="grid grid-cols-4 gap-2 sm:gap-3 justify-items-center">
              {gameState.toolCards.slice(0, 8).map((card, index) => (
                <motion.div
                  key={card.id}
                  className={`rounded-lg shadow-lg cursor-pointer transition-all duration-200 overflow-hidden bg-white ${
                    gameState.selectedCards.some(c => c.id === card.id) 
                      ? 'border-4 border-yellow-400 shadow-yellow-300 scale-110 -translate-y-2' 
                      : 'border-2 border-white shadow-lg hover:scale-105 hover:-translate-y-1'
                  } ${!isRoundActive ? 'opacity-50' : ''}`}
                  style={{ width: '72px', height: '104px' }}
                  whileHover={isRoundActive ? { scale: 1.05, y: -4 } : {}}
                  whileTap={isRoundActive ? { scale: 0.95 } : {}}
                  onClick={() => onCardSelect(card)}
                >
                  <img 
                    src={card.image_path} 
                    alt={`${card.color} ${card.is_king ? '王牌' : card.value}`}
                    className="w-full h-full object-cover rounded-sm"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentNode as HTMLElement;
                      if (parent) {
                        parent.innerHTML = `<div class="w-full h-full flex flex-col items-center justify-center p-1">
                          <div class="text-xs font-bold ${
                            card.color === 'red' ? 'text-red-500' :
                            card.color === 'blue' ? 'text-blue-500' : 'text-gray-800'
                          }">${card.is_king ? '👑' : card.value}</div>
                          <div class="text-xs ${
                            card.color === 'red' ? 'text-red-400' :
                            card.color === 'blue' ? 'text-blue-400' : 'text-gray-600'
                          }">
                            ${card.color === 'red' ? '红' : card.color === 'blue' ? '蓝' : '黑'}
                          </div>
                        </div>`;
                      }
                    }}
                  />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Selected Cards Info */}
          {gameState.selectedCards.length > 0 && (
            <div className="text-center mb-4">
              <div className="text-white text-sm">
                已选择: {gameState.selectedCards.map((card, index) => (
                  <span key={card.id} className="ml-1">
                    {card.is_king ? '👑' : card.value}
                    {index < gameState.selectedCards.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Calculator */}
      <div className="relative z-10 mx-4 mb-4">
        <div 
          className="bg-gradient-to-br from-amber-700 to-amber-900 rounded-xl shadow-xl p-4"
          style={{
            boxShadow: `
              0 0 0 2px rgba(139, 69, 19, 0.8),
              0 4px 16px rgba(0, 0, 0, 0.3),
              inset 0 1px 4px rgba(255, 255, 255, 0.1)
            `
          }}
        >
          {/* Display */}
          <div className="bg-black/80 rounded-lg p-4 mb-4 min-h-[60px] flex items-center">
            <input
              type="text"
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              placeholder="输入表达式..."
              className="w-full bg-transparent text-green-400 text-xl outline-none font-mono"
              disabled={!isRoundActive}
            />
          </div>

          {/* Calculator Buttons - Exact table.html Layout */}
          <div className="grid grid-cols-5 gap-2">
            {/* Row 1: 7, 8, 9, ←, C */}
            <button onClick={() => handleCalculatorInput('7')} disabled={!isRoundActive} className="calc-btn">7</button>
            <button onClick={() => handleCalculatorInput('8')} disabled={!isRoundActive} className="calc-btn">8</button>
            <button onClick={() => handleCalculatorInput('9')} disabled={!isRoundActive} className="calc-btn">9</button>
            <button onClick={handleBackspace} disabled={!isRoundActive} className="calc-btn">←</button>
            <button onClick={handleClear} disabled={!isRoundActive} className="calc-btn bg-red-600">C</button>
            
            {/* Row 2: 4, 5, 6, +, - */}
            <button onClick={() => handleCalculatorInput('4')} disabled={!isRoundActive} className="calc-btn">4</button>
            <button onClick={() => handleCalculatorInput('5')} disabled={!isRoundActive} className="calc-btn">5</button>
            <button onClick={() => handleCalculatorInput('6')} disabled={!isRoundActive} className="calc-btn">6</button>
            <button onClick={() => handleOperatorInput('+')} disabled={!isRoundActive} className="calc-btn">+</button>
            <button onClick={() => handleOperatorInput('-')} disabled={!isRoundActive} className="calc-btn">-</button>
            
            {/* Row 3: 1, 2, 3, x, 确定 */}
            <button onClick={() => handleCalculatorInput('1')} disabled={!isRoundActive} className="calc-btn">1</button>
            <button onClick={() => handleCalculatorInput('2')} disabled={!isRoundActive} className="calc-btn">2</button>
            <button onClick={() => handleCalculatorInput('3')} disabled={!isRoundActive} className="calc-btn">3</button>
            <button onClick={() => handleOperatorInput('×')} disabled={!isRoundActive} className="calc-btn">×</button>
            <button onClick={handleSubmit} disabled={!isRoundActive || isCalculating} className="calc-btn bg-green-600">
              {isCalculating ? '...' : '确定'}
            </button>
          </div>

          {/* Selected Cards Quick Insert */}
          {gameState.selectedCards.length > 0 && (
            <div className="mt-4">
              <div className="text-white text-xs mb-2">快速插入选中卡牌:</div>
              <div className="flex gap-2 justify-center">
                {gameState.selectedCards.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => insertNumber(card)}
                    disabled={!isRoundActive}
                    className="px-3 py-2 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 disabled:opacity-50"
                  >
                    {card.is_king ? '👑' : card.value}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="relative z-10 mx-4 mb-6">
        <div className="flex items-center space-x-2">
          {!isRoundActive ? (
            <button 
              onClick={onStartRound}
              className="font-bold py-3 px-4 rounded-full shadow-lg text-sm bg-green-600 hover:bg-green-700 text-white flex-1"
            >
              🚀 开始抢答
            </button>
          ) : (
            <button 
              onClick={handleSubmit}
              disabled={!expression.trim() || isCalculating}
              className="font-bold py-3 px-4 rounded-full shadow-lg text-sm bg-red-600 hover:bg-red-700 text-white flex-1 disabled:opacity-50"
            >
              💥 提交答案
            </button>
          )}
        </div>
      </div>

      {/* Warning */}
      <div className="relative z-10 mx-4 mb-4">
        <div className="bg-red-900/80 backdrop-blur-sm rounded-lg p-3">
          <p className="text-red-200 text-xs text-center">
            ⚠️ 高手模式: 5秒限时抢答，计算错误会失去目标牌
          </p>
        </div>
      </div>

      {/* Custom styles */}
      <style jsx>{`
        .calc-btn {
          @apply bg-amber-600 hover:bg-amber-700 disabled:bg-gray-600 disabled:opacity-50 
                 text-white font-bold py-3 rounded-lg shadow-md 
                 transition-all duration-150 active:scale-95;
          min-height: 44px;
        }
      `}</style>
    </div>
  )
}