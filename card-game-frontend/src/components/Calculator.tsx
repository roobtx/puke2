'use client';

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

interface CalculatorProps {
  onCalculate?: (expression: string, result: number) => void
  selectedCards?: number[]
  gameMode?: 'beginner' | 'classic' | 'expert'
  disabled?: boolean
  className?: string
}

export default function Calculator({ 
  onCalculate, 
  selectedCards = [], 
  gameMode = 'classic',
  disabled = false,
  className = ''
}: CalculatorProps) {
  const [display, setDisplay] = useState('')
  const [expression, setExpression] = useState('')
  const [previousValue, setPreviousValue] = useState<number | null>(null)
  const [operation, setOperation] = useState<string | null>(null)
  const [waitingForOperand, setWaitingForOperand] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [parenthesesCount, setParenthesesCount] = useState(0) // 追踪未关闭的括号数量

  // Auto-populate with selected card values
  useEffect(() => {
    if (selectedCards.length > 0 && display === '') {
      setDisplay(selectedCards[0].toString())
      setExpression(selectedCards[0].toString())
    }
  }, [selectedCards])

  const inputNumber = (num: string) => {
    if (disabled) return
    
    if (waitingForOperand) {
      setDisplay(num)
      setExpression(prev => prev + num)
      setWaitingForOperand(false)
    } else {
      const newDisplay = display === '' ? num : display + num
      setDisplay(newDisplay)
      
      if (operation && previousValue !== null) {
        setExpression(prev => prev + num)
      } else {
        setExpression(num)
      }
    }
  }

  const inputOperation = (nextOperation: string) => {
    if (disabled) return

    const inputValue = parseFloat(display)

    if (previousValue === null) {
      setPreviousValue(inputValue)
    } else if (operation) {
      const currentValue = previousValue || 0
      const newValue = calculate(currentValue, inputValue, operation)

      setDisplay(String(newValue))
      setPreviousValue(newValue)
    }

    setWaitingForOperand(true)
    setOperation(nextOperation)
    setExpression(prev => prev + ` ${getOperatorSymbol(nextOperation)} `)
  }

  const calculate = (firstValue: number, secondValue: number, operation: string): number => {
    switch (operation) {
      case 'add':
        return firstValue + secondValue
      case 'subtract':
        return firstValue - secondValue
      case 'multiply':
        return firstValue * secondValue
      case 'divide':
        return secondValue !== 0 ? firstValue / secondValue : 0
      default:
        return secondValue
    }
  }

  const getOperatorSymbol = (op: string): string => {
    switch (op) {
      case 'add': return '+'
      case 'subtract': return '-'
      case 'multiply': return '×'
      case 'divide': return '÷'
      default: return op
    }
  }

  const performCalculation = () => {
    if (disabled) return

    try {
      // 使用更安全的表达式求值方法
      const evalExpression = expression
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
      
      // 简单的表达式求值（支持括号）
      const result = Function('"use strict"; return (' + evalExpression + ')')()
      const finalExpression = expression + ` = ${result}`
      
      setDisplay(String(result))
      setHistory(prev => [...prev, finalExpression].slice(-5)) // Keep last 5 calculations
      
      // Call the callback if provided
      if (onCalculate) {
        onCalculate(expression, result)
      }
      
      setPreviousValue(null)
      setOperation(null)
      setExpression('')
      setWaitingForOperand(true)
      setParenthesesCount(0)
    } catch (error) {
      // 如果表达式无效，使用旧的计算方法
      const inputValue = parseFloat(display)
      if (previousValue !== null && operation) {
        const newValue = calculate(previousValue, inputValue, operation)
        const finalExpression = expression + ` = ${newValue}`
        
        setDisplay(String(newValue))
        setHistory(prev => [...prev, finalExpression].slice(-5))
        
        if (onCalculate) {
          onCalculate(expression, newValue)
        }
        
        setPreviousValue(null)
        setOperation(null)
        setExpression('')
        setWaitingForOperand(true)
      }
    }
  }

  const clear = () => {
    setDisplay('')
    setExpression('')
    setPreviousValue(null)
    setOperation(null)
    setWaitingForOperand(false)
    setParenthesesCount(0)
  }

  const clearEntry = () => {
    setDisplay('')
  }

  const inputDecimal = () => {
    if (disabled) return
    
    if (waitingForOperand) {
      setDisplay('0.')
      setExpression(prev => prev + '0.')
      setWaitingForOperand(false)
    } else if (display.indexOf('.') === -1) {
      setDisplay(display + '.')
      setExpression(prev => prev + '.')
    }
  }

  const useCardValue = (cardValue: number) => {
    if (disabled) return
    inputNumber(cardValue.toString())
  }

  // 添加左括号
  const inputLeftParenthesis = () => {
    if (disabled) return
    setExpression(prev => prev + '(')
    setDisplay(display === '' ? '(' : display + '(')
    setParenthesesCount(prev => prev + 1)
    // 播放括号音效
    if (typeof window !== 'undefined') {
      const audio = new Audio('/sound/parenthesis.wav')
      audio.play().catch(() => {})
    }
  }

  // 添加右括号
  const inputRightParenthesis = () => {
    if (disabled || parenthesesCount <= 0) return
    setExpression(prev => prev + ')')
    setDisplay(display + ')')
    setParenthesesCount(prev => prev - 1)
    // 播放括号音效
    if (typeof window !== 'undefined') {
      const audio = new Audio('/sound/parenthesis.wav')
      audio.play().catch(() => {})
    }
  }

  // Available operations based on game mode
  const getAvailableOperations = () => {
    switch (gameMode) {
      case 'beginner':
        return ['multiply'] // Only multiplication for beginner
      case 'classic':
        return ['add', 'subtract', 'multiply', 'divide']
      case 'expert':
        return ['add', 'subtract', 'multiply', 'divide']
      default:
        return ['add', 'subtract', 'multiply', 'divide']
    }
  }

  const buttonVariants = {
    whileHover: { scale: 1.05 },
    whileTap: { scale: 0.95 }
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg p-6 ${className}`}>
      <div className="calculator">
        {/* Display */}
        <div className="mb-4">
          <div className="bg-black border-2 border-gray-800 p-4 rounded-lg shadow-inner">
            {/* Expression display */}
            <div className="text-sm text-blue-400 min-h-[24px] text-right font-mono tracking-wide">
              {expression || ' '}
            </div>
            {/* Main display */}
            <div className="text-4xl font-mono text-right overflow-hidden text-white font-bold tracking-wider bg-black px-2 py-1 rounded border-inner min-h-[3rem]">
              {display || ' '}
            </div>
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="mb-4 max-h-20 overflow-y-auto">
            <div className="text-xs text-gray-500">
              {history.map((calc, index) => (
                <div key={index} className="py-1">{calc}</div>
              ))}
            </div>
          </div>
        )}

        {/* Selected Cards Quick Access */}
        {selectedCards.length > 0 && (
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">选中的卡牌值:</div>
            <div className="flex gap-2 flex-wrap">
              {selectedCards.map((value, index) => (
                <motion.button
                  key={index}
                  variants={buttonVariants}
                  whileHover="whileHover"
                  whileTap="whileTap"
                  onClick={() => useCardValue(value)}
                  disabled={disabled}
                  className="px-3 py-2 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                >
                  {value}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Calculator Buttons */}
        <div className="grid grid-cols-4 gap-3">
          {/* Row 1 */}
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={clear}
            disabled={disabled}
            className="col-span-2 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 font-semibold"
          >
            清空 (C)
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={clearEntry}
            disabled={disabled}
            className="py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 font-semibold"
          >
            CE
          </motion.button>
          {getAvailableOperations().includes('divide') && (
            <motion.button
              variants={buttonVariants}
              whileHover="whileHover"
              whileTap="whileTap"
              onClick={() => inputOperation('divide')}
              disabled={disabled}
              className="py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 font-semibold text-xl"
            >
              ÷
            </motion.button>
          )}

          {/* Row 2 */}
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('7')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            7
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('8')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            8
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('9')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            9
          </motion.button>
          {getAvailableOperations().includes('multiply') && (
            <motion.button
              variants={buttonVariants}
              whileHover="whileHover"
              whileTap="whileTap"
              onClick={() => inputOperation('multiply')}
              disabled={disabled}
              className="py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 font-semibold text-xl"
            >
              ×
            </motion.button>
          )}

          {/* Row 3 */}
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('4')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            4
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('5')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            5
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('6')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            6
          </motion.button>
          {getAvailableOperations().includes('subtract') && (
            <motion.button
              variants={buttonVariants}
              whileHover="whileHover"
              whileTap="whileTap"
              onClick={() => inputOperation('subtract')}
              disabled={disabled}
              className="py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 font-semibold text-xl"
            >
              -
            </motion.button>
          )}

          {/* Row 4 */}
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('1')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            1
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('2')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            2
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('3')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            3
          </motion.button>
          {getAvailableOperations().includes('add') && (
            <motion.button
              variants={buttonVariants}
              whileHover="whileHover"
              whileTap="whileTap"
              onClick={() => inputOperation('add')}
              disabled={disabled}
              className="py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 font-semibold text-xl"
            >
              +
            </motion.button>
          )}

          {/* Row 5 - 添加括号按钮 */}
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={inputLeftParenthesis}
            disabled={disabled}
            className="py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 font-semibold text-xl"
          >
            (
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={() => inputNumber('0')}
            disabled={disabled}
            className="py-3 bg-gray-200 hover:bg-gray-300 rounded-lg disabled:opacity-50 font-semibold text-xl"
          >
            0
          </motion.button>
          <motion.button
            variants={buttonVariants}
            whileHover="whileHover"
            whileTap="whileTap"
            onClick={inputRightParenthesis}
            disabled={disabled || parenthesesCount === 0}
            className="py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 font-semibold text-xl"
          >
            )
          </motion.button>
          {getAvailableOperations().includes('add') && (
            <motion.button
              variants={buttonVariants}
              whileHover="whileHover"
              whileTap="whileTap"
              onClick={performCalculation}
              disabled={disabled}
              className="py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 font-semibold text-xl"
            >
              =
            </motion.button>
          )}
        </div>

        {/* Game mode indicator */}
        <div className="mt-4 text-center">
          <span className="text-xs text-gray-500">
            {gameMode === 'beginner' && '入门模式: 仅支持乘法运算'}
            {gameMode === 'classic' && '经典模式: 支持四则运算'}
            {gameMode === 'expert' && '高手模式: 支持四则运算'}
          </span>
        </div>
      </div>
    </div>
  )
}