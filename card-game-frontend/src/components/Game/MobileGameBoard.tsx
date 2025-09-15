'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ToolCard as ToolCardType, TargetCard as TargetCardType, GameState } from '@/types/game'

interface MobileGameBoardProps {
  gameState: GameState
  onCardSelect: (card: ToolCardType) => void
  onCalculatorSubmit: (expression: string, result: number) => void
  onTargetSelect: (card: TargetCardType) => void
}

export default function MobileGameBoard({ 
  gameState, 
  onCardSelect, 
  onCalculatorSubmit, 
  onTargetSelect 
}: MobileGameBoardProps) {
  const [expression, setExpression] = useState('')
  const [result, setResult] = useState<number | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  
  // Create a simple toast notification
  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const colors = {
      success: '#10b981',
      error: '#ef4444', 
      warning: '#f59e0b',
      info: '#3b82f6'
    }
    
    const toastDiv = document.createElement('div')
    toastDiv.innerHTML = `<div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: ${colors[type]}; color: white; padding: 16px 24px; border-radius: 8px; z-index: 9999; font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); animation: fadeIn 0.3s ease-in-out;">${message}</div>`
    document.body.appendChild(toastDiv)
    setTimeout(() => {
      if (document.body.contains(toastDiv)) {
        document.body.removeChild(toastDiv)
      }
    }, 2000)
  }

  const insertNumber = (num: string) => {
    setExpression(prev => prev + num)
  }
  
  // Insert selected card value
  const insertSelectedCard = (cardIndex: number) => {
    if (gameState.selectedCards[cardIndex]) {
      const card = gameState.selectedCards[cardIndex]
      if (card.is_king) {
        // For king cards, let user choose value 2-9
        const value = prompt('王牌可以是2-9中的任意数字，请输入:')
        if (value && /^[2-9]$/.test(value)) {
          setExpression(prev => prev + value)
        }
      } else {
        setExpression(prev => prev + card.value.toString())
      }
    }
  }

  const insertOperator = (op: string) => {
    setExpression(prev => prev + ` ${op} `)
  }

  const clearExpression = () => {
    setExpression('')
    setResult(null)
  }

  const backspace = () => {
    setExpression(prev => prev.slice(0, -1))
  }

  const calculate = () => {
    setIsCalculating(true)
    
    try {
      // Simple evaluation for beginner mode (multiplication only)
      let calcResult: number;
      
      if (expression.includes(' x ')) {
        const parts = expression.split(' x ')
        if (parts.length === 2) {
          const num1 = parseInt(parts[0].trim())
          const num2 = parseInt(parts[1].trim())
          if (!isNaN(num1) && !isNaN(num2)) {
            calcResult = num1 * num2
            setResult(calcResult)
          }
        }
      } else if (expression.includes(' + ')) {
        const parts = expression.split(' + ')
        if (parts.length === 2) {
          const num1 = parseInt(parts[0].trim())
          const num2 = parseInt(parts[1].trim())
          if (!isNaN(num1) && !isNaN(num2)) {
            calcResult = num1 + num2
            setResult(calcResult)
          }
        }
      } else if (expression.includes(' - ')) {
        const parts = expression.split(' - ')
        if (parts.length === 2) {
          const num1 = parseInt(parts[0].trim())
          const num2 = parseInt(parts[1].trim())
          if (!isNaN(num1) && !isNaN(num2)) {
            calcResult = num1 - num2
            setResult(calcResult)
          }
        }
      // Note: Division not available in table.html design
      } 
    } catch (error) {
      console.error('Calculation error:', error)
      showToast('计算出错，请检查表达式', 'error')
    } finally {
      setIsCalculating(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-cover bg-center bg-no-repeat relative overflow-hidden"
         style={{ 
           backgroundImage: "url('https://img.freepik.com/free-vector/cartoon-wooden-room-interior_1048-2682.jpg')",
           minHeight: 'max(884px, 100vh)'
         }}>
      
      {/* Header */}
      <header className="p-3 flex justify-between items-center z-10">
        <div className="flex items-center space-x-2">
          <button className="bg-gray-800 bg-opacity-50 p-2 rounded-full">
            <span className="text-white text-lg">⚙️</span>
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-gray-800 bg-opacity-50 p-2 rounded-lg flex items-center space-x-1">
            <span className="text-yellow-400">🏆</span>
            <span className="text-white text-sm">{gameState.wonCards.length}</span>
          </div>
          <div className="bg-gray-800 bg-opacity-50 p-2 rounded-lg flex items-center space-x-1">
            <span className="text-red-500">🎯</span>
            <span className="text-white text-sm">{gameState.targetCards.length}</span>
          </div>
        </div>
      </header>

      {/* Main Game Table */}
      <main className="flex-grow flex flex-col justify-center items-center relative">
        {/* 3D Game Table - Square with perspective */}
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-2/3"
          style={{
            transform: 'translate(-50%, -65%) perspective(800px) rotateX(55deg)',
            width: '90vw',
            height: '90vw',
            maxWidth: '400px',
            maxHeight: '400px'
          }}
        >
          <div 
            className="w-full h-full relative"
            style={{
              background: 'linear-gradient(to right, #A0522D, #8B4513, #A0522D)',
              borderRadius: '10%',
              boxShadow: '0 5px 10px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0, 0, 0, 0.7)'
            }}
          >
            {/* Felt Green Playing Surface */}
            <div 
              className="absolute inset-0 m-[5%] flex items-center justify-center"
              style={{
                backgroundColor: '#006400',
                borderRadius: '8%',
                boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.6)'
              }}
            >
              {/* Center Target Cards Area */}
              <div className="grid grid-cols-2 gap-4">
                {gameState.targetCards.slice(0, 4).map((card, index) => (
                  <motion.div
                    key={card.id}
                    initial={{ scale: 0, rotate: 180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="w-20 h-28 cursor-pointer shadow-lg hover:scale-110 transition-transform rounded-lg overflow-hidden"
                    onClick={() => {
                      // Check if calculator result matches target card
                      if (result === card.value) {
                        onTargetSelect(card)
                        // Reset calculator after successful match
                        setExpression('')
                        setResult(null)
                      } else if (result !== null) {
                        // Show toast-style notification instead of alert
                        showToast(`计算结果 ${result} 不等于目标值 ${card.value}`, 'error')
                      } else {
                        showToast('请先使用计算器计算结果', 'warning')
                      }
                    }}
                  >
                    <img 
                      src={`/card/t${card.value}.png`}
                      alt={`Target ${card.value}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Fallback if image doesn't exist
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.nextElementSibling!.classList.remove('hidden');
                      }}
                    />
                    {/* Fallback display */}
                    <div className="hidden w-full h-full bg-gradient-to-b from-orange-200 to-orange-400 rounded-lg border-2 border-orange-600 flex items-center justify-center">
                      <span className="text-orange-800 font-bold text-lg">{card.value}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Player Hand Cards - Flat Layout */}
      <div className="w-full px-4 mb-6">
        <div className="max-w-lg mx-auto">
          <h3 className="text-white text-center mb-3 font-semibold">手牌 ({gameState.selectedCards.length}/2 已选择)</h3>
          <div className="grid grid-cols-4 gap-2 sm:gap-3 justify-items-center">
            {gameState.toolCards.slice(0, 8).map((card, index) => {
              // Use the safe image path generation
              let imagePath = '/card/h2.png'; // default fallback
              if (card.color && (card.is_king || (card.value >= 2 && card.value <= 9))) {
                const colorPrefix = card.color === 'red' ? 'h' : card.color === 'blue' ? 'c' : 's';
                if (card.is_king) {
                  imagePath = `/card/${colorPrefix}k.png`;
                } else {
                  imagePath = `/card/${colorPrefix}${card.value}.png`;
                }
              }

              return (
                <motion.div
                  key={card.id}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.1, type: "spring", stiffness: 260, damping: 20 }}
                  className={`rounded-lg shadow-lg cursor-pointer transition-all duration-200 overflow-hidden bg-white ${
                    gameState.selectedCards.some(c => c.id === card.id) 
                      ? 'border-4 border-yellow-400 shadow-yellow-300 scale-110 -translate-y-2' 
                      : 'border-2 border-white shadow-lg hover:scale-105 hover:-translate-y-1'
                  }`}
                  style={{ width: '72px', height: '104px' }} // Larger cards for better visibility
                  onClick={() => onCardSelect(card)}
                >
                  <img 
                    src={imagePath}
                    alt={`${card.color} ${card.is_king ? 'King' : card.value}`}
                    className="w-full h-full object-cover rounded-lg"
                    onError={(e) => {
                      // Fallback if image doesn't exist
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.nextElementSibling!.classList.remove('hidden');
                    }}
                  />
                  {/* Fallback display */}
                  <div className={`hidden w-full h-full bg-white rounded-lg border flex flex-col justify-between p-2 ${
                    card.color === 'red' ? 'text-red-500' :
                    card.color === 'blue' ? 'text-blue-500' : 'text-gray-800'
                  }`}>
                    <span className="self-start font-bold text-lg">
                      {card.is_king ? '👑' : card.value}
                    </span>
                    <span className="self-center text-2xl">
                      {card.color === 'red' ? '♥' : card.color === 'blue' ? '♦' : '♠'}
                    </span>
                    <span className="self-end font-bold text-lg rotate-180">
                      {card.is_king ? '👑' : card.value}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
          
          {/* Selected Cards Info */}
          {gameState.selectedCards.length > 0 && (
            <div className="mt-4 text-center">
              <div className="bg-black bg-opacity-30 rounded-lg px-4 py-2 inline-block">
                <span className="text-white text-sm">
                  已选择: {gameState.selectedCards.map(c => c.is_king ? '👑' : c.value).join(' × ')}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Wooden Calculator Footer */}
      <footer className="w-full">
        <div 
          className="w-full max-w-sm mx-auto p-3 rounded-t-xl"
          style={{ 
            background: 'linear-gradient(to top, #8B4513, #A0522D)', 
            boxShadow: '0 -5px 15px rgba(0,0,0,0.5)' 
          }}
        >
          <div 
            className="p-3 rounded-lg shadow-inner"
            style={{ background: '#4a3a2a' }}
          >
            {/* Calculator Display */}
            <div 
              className="text-right p-3 rounded text-black text-lg font-mono mb-3 shadow-inner"
              style={{ background: '#8c785d' }}
            >
              <span>{expression || (result !== null ? result.toString() : '0')}</span>
            </div>

            {/* Calculator Buttons - Exact layout from table.html */}
            <div className="grid grid-cols-5 gap-2 text-white">
              {/* Row 1: 7 8 9 ← C */}
              <button 
                onClick={() => insertNumber('7')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                7
              </button>
              <button 
                onClick={() => insertNumber('8')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                8
              </button>
              <button 
                onClick={() => insertNumber('9')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                9
              </button>
              <button 
                onClick={backspace}
                className="bg-[#a0522d] hover:bg-[#b0623d] rounded-md py-2 text-lg font-bold"
              >
                ←
              </button>
              <button 
                onClick={clearExpression}
                className="bg-[#a0522d] hover:bg-[#b0623d] rounded-md py-2 text-lg font-bold"
              >
                C
              </button>

              {/* Row 2: 4 5 6 + - */}
              <button 
                onClick={() => insertNumber('4')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                4
              </button>
              <button 
                onClick={() => insertNumber('5')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                5
              </button>
              <button 
                onClick={() => insertNumber('6')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                6
              </button>
              <button 
                onClick={() => insertOperator(' + ')}
                className="bg-[#a0522d] hover:bg-[#b0623d] rounded-md py-2 text-lg font-bold"
              >
                +
              </button>
              <button 
                onClick={() => insertOperator(' - ')}
                className="bg-[#a0522d] hover:bg-[#b0623d] rounded-md py-2 text-lg font-bold"
              >
                -
              </button>

              {/* Row 3: 1 2 3 x 确定 */}
              <button 
                onClick={() => insertNumber('1')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                1
              </button>
              <button 
                onClick={() => insertNumber('2')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                2
              </button>
              <button 
                onClick={() => insertNumber('3')}
                className="bg-[#6b5a41] hover:bg-[#7d6a51] rounded-md py-2 text-lg font-bold"
              >
                3
              </button>
              <button 
                onClick={() => insertOperator(' x ')}
                className="bg-[#a0522d] hover:bg-[#b0623d] rounded-md py-2 text-lg font-bold"
              >
                x
              </button>
              <button 
                onClick={() => {
                  if (expression.trim()) {
                    calculate()
                  } else {
                    showToast('请先输入表达式', 'warning')
                  }
                }}
                className={`rounded-md py-2 text-lg font-bold flex items-center justify-center ${isCalculating ? 'bg-gray-500' : 'bg-[#a0522d] hover:bg-[#b0623d]'}`}
                disabled={isCalculating}
              >
                确定
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Player Info */}
        <div className="flex items-center justify-center w-full px-4 py-3 bg-black bg-opacity-30">
          <div className="flex items-center space-x-3 relative mr-auto">
            <div className="w-12 h-12 rounded-full border-2 border-yellow-400 bg-blue-500 flex items-center justify-center">
              <span className="text-white font-bold">我</span>
            </div>
            <div>
              <div className="text-white font-bold text-sm">玩家</div>
              <div className="flex items-center text-yellow-300 text-sm">
                <span>💰</span>
                <span>{gameState.wonCards.length}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              className={`font-bold py-2 px-4 rounded-full shadow-lg text-sm ${
                gameState.selectedCards.length === 2 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
              disabled={gameState.selectedCards.length !== 2}
              onClick={() => {
                if (gameState.selectedCards.length === 2) {
                  // Auto-fill selected card values into calculator
                  const card1Value = gameState.selectedCards[0].is_king ? '?' : gameState.selectedCards[0].value.toString()
                  const card2Value = gameState.selectedCards[1].is_king ? '?' : gameState.selectedCards[1].value.toString()
                  if (!gameState.selectedCards[0].is_king && !gameState.selectedCards[1].is_king) {
                    setExpression(`${card1Value} x ${card2Value}`)
                  }
                }
              }}
            >
              计算
            </button>
            <button 
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-full shadow-lg text-sm"
              onClick={() => {
                // Show game hint
                const hintDiv = document.createElement('div')
                hintDiv.innerHTML = `<div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #3b82f6; color: white; padding: 20px 24px; border-radius: 8px; z-index: 9999; font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); max-width: 280px; text-align: center;">
                  <div style="font-weight: bold; margin-bottom: 8px;">💡 游戏提示</div>
                  <div>1. 点击选择2张手牌</div>
                  <div>2. 使用计算器计算</div>
                  <div>3. 点击相应目标牌获得</div>
                </div>`
                document.body.appendChild(hintDiv)
                setTimeout(() => document.body.removeChild(hintDiv), 3000)
              }}
            >
              提示
            </button>
            <button 
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full shadow-lg text-sm"
              onClick={() => {
                setExpression('')
                setResult(null)
                // Clear selected cards by calling parent's selectCard function to deselect
                gameState.selectedCards.forEach(card => onCardSelect(card))
              }}
            >
              重置
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}