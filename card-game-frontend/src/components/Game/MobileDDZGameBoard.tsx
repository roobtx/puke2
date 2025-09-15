'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'
import { ToolCard, TargetCard, GameState } from '@/types/game'
import audioManager from '@/utils/audioManager'
import { getGameSettings } from '@/lib/api'

interface MobileDDZGameBoardProps {
  gameState: GameState
  currentUserId: string
  onSubmitAnswer: (expression: string, targetCards: TargetCard[], usedCardIds?: number[]) => void
  onSelectCards?: (cards: ToolCard[]) => void
  onPassTurn: () => void
  isDealingCards?: boolean
}

export default function MobileDDZGameBoard({
  gameState,
  currentUserId,
  onSubmitAnswer,
  onSelectCards,
  onPassTurn,
  isDealingCards = false
}: MobileDDZGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [lastSelectedCard, setLastSelectedCard] = useState<ToolCard | null>(null) // 最后选择的工具牌
  const [formulaElements, setFormulaElements] = useState<(string | number)[]>([]) // 公式元素数组
  const [selectedTargets, setSelectedTargets] = useState<TargetCard[]>([])
  const [currentOperation, setCurrentOperation] = useState<string>('')
  const [timeoutSeconds, setTimeoutSeconds] = useState<number>(25) // 从settings读取的超时时间
  const [timeLeft, setTimeLeft] = useState<number>(25) // 倒计时
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const prevScoresRef = useRef<Map<string, number>>(new Map())
  // 9月9日修改：控制目标牌显示状态  
  const [showTargetCards, setShowTargetCards] = useState<{ [playerId: string]: boolean }>({})
  const [fadeTargetCards, setFadeTargetCards] = useState<{ [playerId: string]: boolean }>({})
  const [clickTimeout, setClickTimeout] = useState<NodeJS.Timeout | null>(null)
  // 计算器显示框状态
  const [calculatorDisplay, setCalculatorDisplay] = useState<string>('')
  const [currentExpression, setCurrentExpression] = useState<string>('')
  // 王牌选择弹窗状态
  const [showKingSelector, setShowKingSelector] = useState(false)
  const [selectedKingCard, setSelectedKingCard] = useState<ToolCard | null>(null)

  const currentPlayer = gameState.players?.find(p => p.userId.toString() === currentUserId.toString())
  const otherPlayers = gameState.players?.filter(p => p.userId.toString() !== currentUserId.toString()) || []
  const isMyTurn = gameState.currentPlayerId?.toString() === currentUserId.toString()
  const targets = gameState.targetsOnTable || []

  // 紧急修复：如果没有找到currentPlayer，使用第一个玩家作为fallback
  const effectiveCurrentPlayer = currentPlayer || gameState.players?.[0]
  
  // DEBUG: 添加调试日志查看数据流
  console.log('[DEBUG] gameState:', gameState)
  console.log('[DEBUG] currentUserId:', currentUserId)
  console.log('[DEBUG] currentPlayer:', currentPlayer)
  console.log('[DEBUG] otherPlayers:', otherPlayers)
  console.log('[DEBUG] otherPlayers[0] handCards:', otherPlayers[0]?.handCards)
  console.log('[DEBUG] otherPlayers[1] handCards:', otherPlayers[1]?.handCards)
  console.log('[DEBUG] otherPlayers[2] handCards:', otherPlayers[2]?.handCards)
  console.log('[DEBUG] effectiveCurrentPlayer:', effectiveCurrentPlayer)
  console.log('[DEBUG] effectiveCurrentPlayer?.handCards:', effectiveCurrentPlayer?.handCards)
  
  // 更详细的 handCards 调试信息
  const rawHandCards = effectiveCurrentPlayer?.handCards
  console.log('[DEBUG] handCards type:', typeof rawHandCards)
  console.log('[DEBUG] handCards is array:', Array.isArray(rawHandCards))
  console.log('[DEBUG] handCards length/keys:', rawHandCards ? (Array.isArray(rawHandCards) ? rawHandCards.length : Object.keys(rawHandCards).length) : 0)
  console.log('[DEBUG] handCards raw value:', rawHandCards)
  console.log('[DEBUG] handCards JSON:', JSON.stringify(rawHandCards, null, 2))
  
  // 🔧 关键修复：将object类型的handCards转换为array
  const handCards = rawHandCards ? (Array.isArray(rawHandCards) ? rawHandCards : Object.values(rawHandCards)) : []
  console.log('[DEBUG] 转换后 handCards is array:', Array.isArray(handCards))
  console.log('[DEBUG] 转换后 handCards length:', handCards.length)
  
  if (handCards && handCards[0]) {
    console.log('[DEBUG] first card:', JSON.stringify(handCards[0], null, 2))
  }
  
  // 测试 map 函数
  console.log('[DEBUG] handCards.map test:', handCards?.map ? 'map function exists' : 'no map function')
  if (handCards && Array.isArray(handCards)) {
    console.log('[DEBUG] Map result length:', handCards.map(card => card.id).length)
    console.log('[DEBUG] Card IDs:', handCards.map(card => card.id))
  }

  // 头像映射
  const avatarImages = [
    '/avatar1.jpg', // 骑士少女
    '/avatar2.jpg', // 魔法师男孩 
    '/avatar3.jpg', // 小龙
    '/avatar4.jpg'  // 探险家女孩
  ]

  // 背景音乐控制
  useEffect(() => {
    // 组件挂载时启动背景音乐
    audioManager.startBackgroundMusic()
    
    // 组件卸载时停止背景音乐
    return () => {
      audioManager.stopBackgroundMusic()
    }
  }, [])

  // 监测分数变化并播放加分音效
  useEffect(() => {
    if (gameState.players) {
      gameState.players.forEach(player => {
        const playerId = player.userId.toString()
        const currentScore = player.score || 0
        const prevScore = prevScoresRef.current.get(playerId) || 0
        
        // 如果分数增加了，播放加分音效
        if (currentScore > prevScore && prevScore !== 0) {
          audioManager.playScoreSound()
        }
        
        // 更新记录的分数
        prevScoresRef.current.set(playerId, currentScore)
      })
    }
  }, [gameState.players])

  // 加载游戏设置配置
  useEffect(() => {
    const loadGameSettings = async () => {
      try {
        // 暂时使用lobby级别，后续可根据实际房间级别调整
        const response = await getGameSettings('lobby')
        if (response.success && response.data) {
          const settings = response.data
          setTimeoutSeconds(settings.timeout_seconds || 25)
        }
      } catch (error) {
        console.error('加载游戏设置失败，使用默认值:', error)
        setTimeoutSeconds(25)
      }
    }
    
    loadGameSettings()
  }, [])

  // 发牌音效
  useEffect(() => {
    if (isDealingCards) {
      audioManager.playDealSound()
    }
  }, [isDealingCards])

  // 倒计时逻辑 - 使用settings中的timeout_seconds
  useEffect(() => {
    // 当有玩家在进行回合时开始倒计时（不管是不是自己）
    if (gameState.currentPlayerId) {
      // 基于服务器 roundStartTime 计算剩余，避免无意义重置
      const limitSec = Number(gameState.timeLimit || timeoutSeconds);
      const startMs = gameState.roundStartTime || Date.now();
      const remainMs = startMs + limitSec * 1000 - Date.now();
      const initialRemaining = Math.max(0, Math.ceil(remainMs / 1000));
      setTimeLeft(initialRemaining)

      // 清除之前的计时器
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }

      // 开始新的倒计时
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // 时间到，如果是自己的回合则自动跳过
            if (isMyTurn) {
              clearInterval(timerRef.current!)
              timerRef.current = null
              onPassTurn()
            }
            return 0 // 停在0，不重置
          }
          return prev - 1
        })
      }, 1000)
    } else {
      // 没有进行中的回合，清除计时器
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
    
    // 清理函数
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [gameState.currentPlayerId, gameState.roundStartTime, timeoutSeconds])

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

    // 如果是王牌，显示选择弹窗
    if (card.is_king) {
      setSelectedKingCard(card)
      setShowKingSelector(true)
      return
    }

    // 播放卡牌数字音效
    audioManager.playNumberSound(card.value)

    // 新逻辑：只保留最后点击的工具牌
    setLastSelectedCard(card)

    // 如果公式中最后一个元素是运算符或括号，则添加这个数字
    const lastElement = formulaElements[formulaElements.length - 1]
    let newFormula: (string | number)[]

    if (typeof lastElement === 'string' && ['+', '-', '×', '÷', '('].includes(lastElement)) {
      // 直接添加到公式中
      newFormula = [...formulaElements, card.value]
      setFormulaElements(newFormula)
      setSelectedCards([...selectedCards, card])
    } else {
      // 替换最后的数字或开始新公式
      if (formulaElements.length === 0) {
        newFormula = [card.value]
        setFormulaElements(newFormula)
        setSelectedCards([card])
      } else if (typeof formulaElements[formulaElements.length - 1] === 'number') {
        // 替换最后的数字
        newFormula = [...formulaElements.slice(0, -1), card.value]
        setFormulaElements(newFormula)
        // 更新selectedCards以反映当前使用的卡片
        const newCards = selectedCards.slice(0, -1)
        setSelectedCards([...newCards, card])
      } else {
        newFormula = formulaElements
      }
    }

    // 立即更新显示（使用newFormula而不是异步的formulaElements）
    const display = newFormula.map(elem => {
      if (typeof elem === 'number') {
        return elem.toString()
      }
      return elem
    }).join(' ')
    setCalculatorDisplay(display)
    setCurrentExpression(display)
  }
  
  // 处理王牌数字选择
  const handleKingNumberSelect = (number: number) => {
    if (!selectedKingCard) return

    // 播放数字音效
    audioManager.playNumberSound(number)

    // 将王牌作为选中的数字添加到表达式
    const virtualCard = { ...selectedKingCard, value: number, is_king: false }

    // 新逻辑：只保留最后选择的牌
    setLastSelectedCard(virtualCard)

    // 添加到公式中
    const lastElement = formulaElements[formulaElements.length - 1]
    if (typeof lastElement === 'string' && ['+', '-', '×', '÷', '('].includes(lastElement)) {
      setFormulaElements([...formulaElements, number])
      setSelectedCards([...selectedCards, virtualCard])
    } else {
      if (formulaElements.length === 0) {
        setFormulaElements([number])
        setSelectedCards([virtualCard])
      } else if (typeof formulaElements[formulaElements.length - 1] === 'number') {
        const newFormula = [...formulaElements.slice(0, -1), number]
        setFormulaElements(newFormula)
        const newCards = selectedCards.slice(0, -1)
        setSelectedCards([...newCards, virtualCard])
      }
    }

    setShowKingSelector(false)
    setSelectedKingCard(null)
    updateCalculatorDisplay()
  }

  const handleTargetSelect = (target: TargetCard) => {
    if (!isMyTurn) return

    // 播放目标牌数字音效
    audioManager.playNumberSound(target.value)

    // 检查公式是否完整（至少需要: 数字 运算符 数字）
    const hasValidFormula = () => {
      if (formulaElements.length < 3) return false

      // 检查是否有至少两个数字和一个运算符
      const numbers = formulaElements.filter(elem => typeof elem === 'number')
      const operators = formulaElements.filter(elem =>
        typeof elem === 'string' && ['+', '-', '×', '÷'].includes(elem)
      )

      return numbers.length >= 2 && operators.length >= 1
    }

    // 调试信息
    console.log('[DEBUG] ========== TARGET SELECTION ==========')
    console.log('[DEBUG] Target selected:', target.value)
    console.log('[DEBUG] Formula elements:', formulaElements)
    console.log('[DEBUG] Selected cards:', selectedCards.length, selectedCards.map(c => c.value))
    console.log('[DEBUG] Has valid formula:', hasValidFormula())

    // 自动提交：如果已有完整公式
    if (hasValidFormula() && isMyTurn) {
      console.log('[DEBUG] 🚀 AUTO SUBMITTING...')

      // 构建表达式字符串
      const expr = formulaElements.map(elem => {
        if (typeof elem === 'number') {
          return elem.toString()
        }
        return elem
      }).join(' ')

      console.log('[DEBUG] Expression:', expr)
      console.log('[DEBUG] Target for submission:', target.value)

      // 先设置目标牌选择，让用户看到反馈
      setSelectedTargets([target])

      // 延迟一点点提交，让用户看到选择效果
      setTimeout(() => {
        try {
          // 传递使用的工具牌ID
          const usedCardIds = selectedCards.map(card => card.id)
          onSubmitAnswer(expr, [target], usedCardIds)
          console.log('[DEBUG] ✅ Auto submit completed')

          // 提交成功后清除状态
          setSelectedCards([])
          setLastSelectedCard(null)
          setFormulaElements([])
          setSelectedTargets([])
          setCurrentOperation('')
          setCalculatorDisplay('')
          setCurrentExpression('')

          // 播放加分音效
          audioManager.playScoreSound()
        } catch (error) {
          console.error('[DEBUG] ❌ Auto submit failed:', error)
        }
      }, 200)

    } else {
      console.log('[DEBUG] ⚠️ Auto submit conditions NOT met')
      console.log('[DEBUG]   Has valid formula:', hasValidFormula())
      console.log('[DEBUG]   Is my turn:', isMyTurn)

      // 如果条件不满足，只是选择目标牌（原有逻辑）
      setSelectedTargets([target])
      console.log('[DEBUG] Target added to selection, waiting for complete expression')
    }
    console.log('[DEBUG] ==========================================')
  }

  // 统一更新计算器显示 - 基于公式元素数组
  const updateCalculatorDisplay = () => {
    if (formulaElements.length === 0 && !lastSelectedCard) {
      setCalculatorDisplay('')
      setCurrentExpression('')
      return
    }

    // 如果有公式元素，显示公式
    if (formulaElements.length > 0) {
      const display = formulaElements.map(elem => {
        if (typeof elem === 'number') {
          return elem.toString()
        }
        return elem
      }).join(' ')
      setCalculatorDisplay(display)
      setCurrentExpression(display)
    } else if (lastSelectedCard) {
      // 只有最后选择的牌，显示它
      setCalculatorDisplay(lastSelectedCard.value.toString())
      setCurrentExpression(lastSelectedCard.value.toString())
    }
  }

  const handleCalculatorButton = (op: string) => {
    if (!isMyTurn) return

    // 播放操作按钮音效
    if (op === '+' || op === '-' || op === '×' || op === '÷' || op === '=') {
      audioManager.playOperatorSound(op as any)
    }

    // 处理括号
    if (op === '(' || op === ')') {
      // 播放括号音效
      audioManager.playBracketSound()

      // 添加括号到公式元素
      const newFormula = [...formulaElements, op]
      setFormulaElements(newFormula)

      // 立即更新显示
      const display = newFormula.map(elem => {
        if (typeof elem === 'number') {
          return elem.toString()
        }
        return elem
      }).join(' ')
      setCalculatorDisplay(display)
      setCurrentExpression(display)
      return
    }

    // 处理运算符
    if (['+', '-', '×', '÷'].includes(op)) {
      // 如果有最后选择的牌但还没添加到公式中
      if (lastSelectedCard && formulaElements.length === 0) {
        setFormulaElements([lastSelectedCard.value, op])
        setSelectedCards([lastSelectedCard]) // 锁定这张牌
      } else if (formulaElements.length > 0) {
        // 检查最后一个元素
        const lastElement = formulaElements[formulaElements.length - 1]
        if (typeof lastElement === 'number' || lastElement === ')') {
          // 可以添加运算符
          setFormulaElements([...formulaElements, op])
          // 如果有lastSelectedCard，将其加入selectedCards表示已使用
          if (lastSelectedCard && !selectedCards.some(c => c.id === lastSelectedCard.id)) {
            setSelectedCards([...selectedCards, lastSelectedCard])
          }
        } else if (typeof lastElement === 'string' && ['+', '-', '×', '÷'].includes(lastElement)) {
          // 替换最后的运算符
          const newFormula = [...formulaElements.slice(0, -1), op]
          setFormulaElements(newFormula)
        }
      }
      setCurrentOperation(op)
    }

    updateCalculatorDisplay()
  }
  
  // 清除计算器显示
  const handleClearCalculator = () => {
    setSelectedCards([])
    setLastSelectedCard(null)
    setFormulaElements([])
    setSelectedTargets([])
    setCurrentOperation('')
    setCalculatorDisplay('')
    setCurrentExpression('')
  }

  const handleSubmit = () => {
    // 检查公式是否完整
    const hasValidFormula = () => {
      if (formulaElements.length < 3) return false
      const numbers = formulaElements.filter(elem => typeof elem === 'number')
      const operators = formulaElements.filter(elem =>
        typeof elem === 'string' && ['+', '-', '×', '÷'].includes(elem)
      )
      return numbers.length >= 2 && operators.length >= 1
    }

    if (!isMyTurn || !hasValidFormula() || selectedTargets.length === 0) {
      return
    }

    // 构建表达式字符串
    const expr = formulaElements.map(elem => {
      if (typeof elem === 'number') {
        return elem.toString()
      }
      return elem
    }).join(' ')

    const usedCardIds = selectedCards.map(card => card.id)
    onSubmitAnswer(expr, selectedTargets, usedCardIds)

    // 清除状态
    setSelectedCards([])
    setLastSelectedCard(null)
    setFormulaElements([])
    setSelectedTargets([])
    setCurrentOperation('')
    setCalculatorDisplay('')
    setCurrentExpression('')
  }

  const toggleMute = () => {
    const newMutedState = !isMuted
    setIsMuted(newMutedState)
    audioManager.setMuted(newMutedState)
  }

  // 9月9日修改：处理头像点击，显示/隐藏目标牌 - 2秒后渐隐
  const handleAvatarClick = (playerId: string) => {
    // 清除之前的定时器
    if (clickTimeout) {
      clearTimeout(clickTimeout)
    }
    
    // 切换显示状态
    setShowTargetCards(prev => ({
      ...prev,
      [playerId]: !prev[playerId]
    }))
    
    // 重置渐隐状态
    setFadeTargetCards(prev => ({
      ...prev,
      [playerId]: false
    }))
    
    // 如果显示了，1.5秒后开始渐隐，2秒后完全隐藏
    if (!showTargetCards[playerId]) {
      const fadeTimeout = setTimeout(() => {
        // 开始渐隐效果
        setFadeTargetCards(prev => ({
          ...prev,
          [playerId]: true
        }))
        
        // 500ms后完全隐藏
        setTimeout(() => {
          setShowTargetCards(prev => ({
            ...prev,
            [playerId]: false
          }))
          setFadeTargetCards(prev => ({
            ...prev,
            [playerId]: false
          }))
        }, 500)
      }, 1500)
      setClickTimeout(fadeTimeout as any)
    }
  }

  return (
    <>
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .target-card-fade {
          transition: opacity 0.5s ease-out;
          opacity: 1;
        }
        .target-card-fade.fading {
          opacity: 0;
        }
      `}</style>
      <div className="relative w-full h-screen overflow-hidden">
      
      {/* DDZ背景 - 高分辨率裁剪 */}
      <div 
        className="absolute inset-0 opacity-90"
        style={{
          backgroundImage: 'url(/ddz-beijing.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat'
        }}
      />
      
      {/* 背景遮罩 */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/5 to-black/20" />

      {/* 游戏界面 */}
      <div className="relative z-10 w-full h-full flex flex-col">
        
        {/* 顶部状态栏 */}
        <div className="h-12 flex items-center justify-center px-3 pt-1 relative">
          <div className="absolute left-3 flex items-center space-x-3">
            <button className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center text-white">
              ⚙️
            </button>
          </div>
          
          <div className="flex items-center space-x-2 absolute" style={{ left: '12px !important', top: '4px' }}>
            <div className="bg-yellow-500 text-black px-2 py-1 rounded-full text-xs font-bold">
              💰 12.5万
            </div>
            <div className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
              ❤️ 8520
            </div>
          </div>
          
          {/* 静音按钮 - 右上角 */}
          <div className="absolute right-3 top-1">
            <button 
              onClick={toggleMute}
              className="w-10 h-10 bg-gray-600 hover:bg-gray-700 rounded-full flex items-center justify-center text-white transition-colors"
              title={isMuted ? "开启声音" : "静音"}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>
          </div>
          
          <div className="absolute left-12" style={{ top: '50px' }}>
            <button className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-white text-xs">
              ☰
            </button>
          </div>
        </div>

        {/* 对面玩家 */}
        {otherPlayers[0] && (
          <div className="flex flex-col items-center mt-1 mb-2">
            <div className="relative mb-1">
              {/* 得分显示 - 在头像上方 */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                {otherPlayers[0].score || 0}
              </div>
              
              {/* 9月9日修改: 获得的目标牌默认隐藏，点击头像才显示，2秒后渐隐 */}
              {showTargetCards[otherPlayers[0].userId] && otherPlayers[0].wonCards && otherPlayers[0].wonCards.length > 0 && (
                <div className={`absolute -left-12 top-0 flex target-card-fade ${fadeTargetCards[otherPlayers[0].userId] ? 'fading' : ''}`}>
                  {otherPlayers[0].wonCards.slice(-5).map((targetCard, index) => (
                    <div 
                      key={targetCard.id} 
                      style={{ 
                        transform: 'scale(0.5)', 
                        marginLeft: index === 0 ? '0' : '-12px',
                        zIndex: 10 + index
                      }}
                    >
                      <TargetCardComponent
                        card={targetCard}
                        isSelected={false}
                        size="sm"
                      />
                    </div>
                  ))}
                </div>
              )}
              
              {/* 玩家头像 - 9月9日修改: 添加点击事件 */}
              <div 
                className="w-18 h-18 rounded-full overflow-hidden border-3 border-white shadow-lg bg-white cursor-pointer"
                onClick={() => handleAvatarClick(otherPlayers[0].userId)}
                style={{
                  backgroundImage: `url(${avatarImages[0]})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  width: '72px',
                  height: '72px'
                }}
              />
              {/* 玩家昵称 */}
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-sm px-2 py-1 rounded whitespace-nowrap font-bold max-w-20 truncate">
                {otherPlayers[0].nickname}
              </div>
              
              {/* 回合指示 - 显示思考中和倒计时 */}
              {gameState.currentPlayerId?.toString() === otherPlayers[0].userId.toString() && (
                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-yellow-400 text-black px-2 py-1 rounded text-xs animate-pulse">
                  思考中... ⏱️{timeLeft}秒
                </div>
              )}
            </div>
            
            {/* 对手明牌显示 - 在头像下方 */}
            <div className="flex space-x-2 mt-8" style={{ maxWidth: '300px' }}>
              {otherPlayers[0].handCards?.slice(0, 3).map((card, index) => (
                <div key={card.id} style={{ transform: 'scale(1.2)', zIndex: 5 }}>
                  <ToolCardComponent
                    card={convertToolCard(card)}
                    isSelected={selectedCards.some(c => c.id === card.id)}
                    isDisabled={!isMyTurn}
                    size="md"
                    onClick={() => handleCardSelect(convertToolCard(card))}
                  />
                </div>
              )) || (
                <div className="text-white text-xs">无手牌</div>
              )}
            </div>
          </div>
        )}

        {/* 中央游戏区域 */}
        <div className="flex-1 flex items-center justify-center relative px-6">
          
          {/* 左侧玩家 */}
          {otherPlayers[1] && (
            <div className="absolute left-2 top-1/2 -translate-y-1/2">
              <div className="flex flex-col items-center">
                {/* 左侧玩家明牌显示 */}
                <div className="flex flex-col space-y-2 mb-10">
                  {otherPlayers[1].handCards?.slice(0, 2).map((card, index) => (
                    <div key={card.id} style={{ transform: 'scale(1.2)', zIndex: 10 }}>
                      <ToolCardComponent
                        card={convertToolCard(card)}
                        isSelected={selectedCards.some(c => c.id === card.id)}
                        isDisabled={false}
                        size="md"
                        onClick={() => handleCardSelect(convertToolCard(card))}
                      />
                    </div>
                  )) || (
                    <div className="text-white text-xs">无手牌</div>
                  )}
                </div>

                {/* 玩家头像 */}
                <div className="relative mb-1">
                  {/* 得分显示 - 在头像上方 */}
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-yellow-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-lg">
                    {otherPlayers[1].score || 0}
                  </div>
                  
                  {/* 9月9日修改: 获得的目标牌默认隐藏，点击头像才显示，2秒后渐隐 */}
                  {showTargetCards[otherPlayers[1].userId] && otherPlayers[1].wonCards && otherPlayers[1].wonCards.length > 0 && (
                    <div className={`absolute -right-12 top-0 flex flex-col target-card-fade ${fadeTargetCards[otherPlayers[1].userId] ? 'fading' : ''}`}>
                      {otherPlayers[1].wonCards.slice(-5).map((targetCard, index) => (
                        <div 
                          key={targetCard.id} 
                          style={{ 
                            transform: 'scale(0.5)', 
                            marginTop: index === 0 ? '0' : '-8px',
                            zIndex: 10 + index
                          }}
                        >
                          <TargetCardComponent
                            card={targetCard}
                            isSelected={false}
                            size="sm"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div 
                    className="rounded-full overflow-hidden border-3 border-white shadow-lg bg-white cursor-pointer"
                    onClick={() => handleAvatarClick(otherPlayers[1].userId)}
                    style={{
                      backgroundImage: `url(${avatarImages[1]})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      width: '60px',
                      height: '60px'
                    }}
                  />
                  {/* 玩家昵称 */}
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-1 rounded max-w-16 truncate font-bold">
                    {otherPlayers[1].nickname}
                  </div>
                  
                  {/* 回合指示 - 显示思考中和倒计时 */}
                  {gameState.currentPlayerId?.toString() === otherPlayers[1].userId.toString() && (
                    <div className="absolute -left-8 top-1/2 -translate-y-1/2 bg-yellow-400 text-black px-2 py-1 rounded text-xs animate-pulse">
                      思考中... ⏱️{timeLeft}秒
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 右侧玩家 */}
          {otherPlayers[2] && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <div className="flex flex-col items-center">
                {/* 右侧玩家明牌显示 */}
                <div className="flex flex-col space-y-2 mb-10">
                  {otherPlayers[2].handCards?.slice(0, 2).map((card, index) => (
                    <div key={card.id} style={{ transform: 'scale(1.2)', zIndex: 10 }}>
                      <ToolCardComponent
                        card={convertToolCard(card)}
                        isSelected={selectedCards.some(c => c.id === card.id)}
                        isDisabled={false}
                        size="md"
                        onClick={() => handleCardSelect(convertToolCard(card))}
                      />
                    </div>
                  )) || (
                    <div className="text-white text-xs">无手牌</div>
                  )}
                </div>

                {/* 玩家头像 */}
                <div className="relative mb-1">
                  {/* 得分显示 - 在头像上方 */}
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-yellow-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-lg">
                    {otherPlayers[2].score || 0}
                  </div>
                  
                  {/* 9月9日修改: 获得的目标牌默认隐藏，点击头像才显示，2秒后渐隐 */}
                  {showTargetCards[otherPlayers[2].userId] && otherPlayers[2].wonCards && otherPlayers[2].wonCards.length > 0 && (
                    <div className={`absolute -left-12 top-0 flex flex-col target-card-fade ${fadeTargetCards[otherPlayers[2].userId] ? 'fading' : ''}`}>
                      {otherPlayers[2].wonCards.slice(-5).map((targetCard, index) => (
                        <div 
                          key={targetCard.id} 
                          style={{ 
                            transform: 'scale(0.5)', 
                            marginTop: index === 0 ? '0' : '-8px',
                            zIndex: 10 + index
                          }}
                        >
                          <TargetCardComponent
                            card={targetCard}
                            isSelected={false}
                            size="sm"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div 
                    className="rounded-full overflow-hidden border-3 border-white shadow-lg bg-white cursor-pointer"
                    onClick={() => handleAvatarClick(otherPlayers[2].userId)}
                    style={{
                      backgroundImage: `url(${avatarImages[2]})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      width: '60px',
                      height: '60px'
                    }}
                  />
                  {/* 玩家昵称 */}
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-1 rounded max-w-16 truncate font-bold">
                    {otherPlayers[2].nickname}
                  </div>
                  
                  {/* 回合指示 - 显示思考中和倒计时 */}
                  {gameState.currentPlayerId?.toString() === otherPlayers[2].userId.toString() && (
                    <div className="absolute -right-8 top-1/2 -translate-y-1/2 bg-yellow-400 text-black px-2 py-1 rounded text-xs animate-pulse">
                      思考中... ⏱️{timeLeft}秒
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 中央绿色游戏桌 - 3D透视效果 */}
          <div className="relative" style={{ perspective: '600px' }}>
            <div
              className="bg-green-600 shadow-2xl"
              style={{
                width: '280px',
                height: '300px', 
                borderRadius: '16px',
                border: '7px solid #8b4513',
                boxShadow: '0 10px 28px rgba(0,0,0,0.35), inset 0 0 18px rgba(0,0,0,0.1)',
                transform: 'rotateX(35deg)',
                transformStyle: 'preserve-3d'
              }}
            >
              {/* 规则5.4: 2行显示 - 第一行目标牌，第二行工具牌 */}
              <div className="absolute inset-0 p-3 flex flex-col items-center justify-center">
                {/* 第一行：目标牌 */}
                <div className="grid grid-cols-4 gap-2 w-full justify-items-center mb-1">
                  {targets.slice(0, 4).map((card, index) => (
                    <motion.div
                      key={card.id}
                      data-testid="target-card"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className={`cursor-pointer transform transition-all hover:scale-105 ${
                        selectedTargets.some(t => t.id === card.id) 
                          ? 'ring-3 ring-yellow-400 scale-105' 
                          : ''
                      }`}
                      onClick={() => handleTargetSelect(convertTargetCard(card))}
                    >
                      <div style={{ transform: 'scale(0.9)' }}>
                        <TargetCardComponent
                          card={convertTargetCard(card)}
                          isSelected={selectedTargets.some(t => t.id === card.id)}
                          size="md"
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                {/* 第二行和第三行：桌面工具牌 - 2排平铺布局 */}
                {gameState.toolsOnTable && gameState.toolsOnTable.length > 0 && (
                  <div className="w-full">
                    {/* 工具牌分为2排，每排最多4张，总共最多8张 */}
                    <div className="grid grid-cols-4 gap-2 justify-items-center">
                      {/* 第一排工具牌 (0-3) */}
                      {gameState.toolsOnTable.slice(0, 4).map((card, index) => (
                        <motion.div
                          key={`table-${card.id}-${index}`}
                          data-testid="table-tool-card"
                          initial={{ y: -20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: index * 0.1 }}
                          className={`cursor-pointer transform transition-all hover:scale-105 ${
                            selectedCards.some(c => c.id === card.id) 
                              ? 'ring-3 ring-blue-400 scale-105' 
                              : ''
                          }`}
                          onClick={() => handleCardSelect(convertToolCard(card))}
                        >
                          <div style={{ transform: 'scale(0.9)' }}>
                            <ToolCardComponent
                              card={convertToolCard(card)}
                              isSelected={selectedCards.some(c => c.id === card.id)}
                              isDisabled={false}
                              size="md"
                              onClick={() => handleCardSelect(convertToolCard(card))}
                            />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    {/* 第二排工具牌 (4-7) */}
                    {gameState.toolsOnTable.length > 4 && (
                      <div className="grid grid-cols-4 gap-2 justify-items-center mt-1">
                        {gameState.toolsOnTable.slice(4, 8).map((card, index) => (
                          <motion.div
                            key={`table-${card.id}-${index+4}`}
                            data-testid="table-tool-card"
                            initial={{ y: -20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: (index + 4) * 0.1 }}
                            className={`cursor-pointer transform transition-all hover:scale-105 ${
                              selectedCards.some(c => c.id === card.id) 
                                ? 'ring-3 ring-blue-400 scale-105' 
                                : ''
                            }`}
                            onClick={() => handleCardSelect(convertToolCard(card))}
                          >
                            <div style={{ transform: 'scale(0.9)' }}>
                              <ToolCardComponent
                                card={convertToolCard(card)}
                                isSelected={selectedCards.some(c => c.id === card.id)}
                                isDisabled={false}
                                size="md"
                                onClick={() => handleCardSelect(convertToolCard(card))}
                              />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 计算器显示框 - 在手牌上方，桌面下方的正确位置 */}
        {isMyTurn && calculatorDisplay && (
          <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: '320px', zIndex: 10 }}>
            <div className="bg-black/80 text-white px-6 py-3 rounded-lg shadow-lg border-2 border-yellow-400">
              <div className="text-2xl font-mono font-bold text-center">
                {calculatorDisplay}
              </div>
            </div>
          </div>
        )}
        
        {/* 右下角红色取消按钮 */}
        {isMyTurn && (selectedCards.length > 0 || calculatorDisplay) && (
          <button
            onClick={handleClearCalculator}
            className="absolute right-4 bottom-32 w-14 h-14 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg z-20 flex items-center justify-center"
          >
            <span className="text-2xl font-bold">×</span>
          </button>
        )}
        
        {/* 底部手牌区域 */}
        <div className="pt-8 pb-6" style={{ position: 'relative', zIndex: 5 }}>
          <div className="px-4">
            
            {/* 手牌展示 */}
            <div className="w-full mb-6" style={{ position: 'relative', zIndex: 20 }}>
              <div 
                className="flex justify-center space-x-3 overflow-x-auto px-3 pb-6 scrollbar-hide"
                style={{ 
                  minHeight: '180px',
                  width: '100%',
                  maxWidth: '100vw',
                  paddingTop: '40px',
                  background: 'transparent'
                }}
              >
                {effectiveCurrentPlayer?.handCards?.map((card, index) => (
                  <motion.div
                    key={card.id}
                    data-testid="player-hand-card"
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ 
                      y: selectedCards.some(c => c.id === card.id) ? -15 : 0,
                      opacity: 1
                    }}
                    transition={{ delay: index * 0.05 }}
                    className={`player-card cursor-pointer transform transition-all hover:scale-105 flex-shrink-0 ${!isMyTurn ? 'opacity-50 pointer-events-none' : ''}`}
                    onClick={() => handleCardSelect(convertToolCard(card))}
                    style={{ minWidth: '70px' }}
                  >
                    <div style={{ transform: 'scale(1.2)' }}>
                      <ToolCardComponent
                        card={convertToolCard(card)}
                        isSelected={selectedCards.some(c => c.id === card.id)}
                        isDisabled={false}
                        size="md"
                        onClick={() => handleCardSelect(convertToolCard(card))}
                      />
                    </div>
                  </motion.div>
                )) || (
                  <div className="text-white text-center py-4">
                    {console.log('[DEBUG] No handCards available, showing fallback')}
                    等待发牌...
                  </div>
                )}
              </div>
            </div>

            {/* 操作区域 */}
            <div className="flex flex-col space-y-3">
              
              {/* 操作按钮区 */}
              <div className="flex items-center justify-center space-x-3">
                
                {/* 运算符选择 */}
                <div className="flex space-x-2">
                  {/* 左括号 */}
                  <button
                    onClick={() => handleCalculatorButton('(')}
                    disabled={!isMyTurn}
                    className="w-14 h-14 rounded-lg text-xl font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 shadow-lg"
                  >
                    (
                  </button>
                  
                  {/* 运算符 */}
                  {['+', '-', '×', '÷'].map(op => (
                    <button
                      key={op}
                      onClick={() => handleCalculatorButton(op)}
                      disabled={!isMyTurn}
                      className={`w-14 h-14 rounded-lg text-xl font-bold ${
                        currentOperation === op 
                          ? 'bg-blue-500 text-white' 
                          : 'bg-gray-600 text-white hover:bg-gray-500'
                      } disabled:opacity-50 shadow-lg transition-all hover:scale-105`}
                    >
                      {op}
                    </button>
                  ))}
                  
                  {/* 右括号 */}
                  <button
                    onClick={() => handleCalculatorButton(')')}
                    disabled={!isMyTurn}
                    className="w-14 h-14 rounded-lg text-xl font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 shadow-lg"
                  >
                    )
                  </button>
                </div>


                {/* 主要操作按钮 */}
                <div className="flex justify-start space-x-2">
                  
                  <button
                    onClick={() => {
                      audioManager.playSkipSound()
                      onPassTurn()
                    }}
                    disabled={!isMyTurn}
                    className="bg-red-600 hover:bg-red-700 disabled:bg-gray-500 text-white px-4 py-3 rounded-lg text-sm font-bold shadow-lg"
                  >
                    跳过
                  </button>
                </div>
              </div>
              
              {/* 当前玩家信息 */}
              <div className="flex flex-col items-center">
                <div className="relative">
                  {/* 得分显示 - 在头像右侧 */}
                  <div className="absolute -right-8 top-1/2 -translate-y-1/2 bg-yellow-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-lg">
                    {effectiveCurrentPlayer?.score || 0}
                  </div>
                  
                  {/* 规则5.2: 获得的目标牌重叠显示在头像左侧 - 9月9日修改: 默认隐藏，点击头像才显示 */}
                  {showTargetCards[effectiveCurrentPlayer?.userId] && effectiveCurrentPlayer?.wonCards && effectiveCurrentPlayer?.wonCards.length > 0 && (
                    <div className={`absolute -left-12 top-0 flex target-card-fade ${fadeTargetCards[effectiveCurrentPlayer?.userId] ? 'fading' : ''}`}>
                      {effectiveCurrentPlayer?.wonCards.slice(-5).map((targetCard, index) => (
                        <div 
                          key={targetCard.id} 
                          style={{ 
                            transform: 'scale(0.4)', 
                            marginLeft: index === 0 ? '0' : '-8px',
                            zIndex: 10 + index
                          }}
                        >
                          <TargetCardComponent
                            card={targetCard}
                            isSelected={false}
                            size="sm"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div 
                    className="w-12 h-12 rounded-full overflow-hidden border-2 border-white bg-white cursor-pointer"
                    onClick={() => handleAvatarClick(effectiveCurrentPlayer?.userId.toString())}
                    style={{
                      backgroundImage: `url(${avatarImages[3]})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}
                  />
                  {/* 玩家昵称和倒计时 */}
                  <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-0.5 rounded whitespace-nowrap font-bold">
                    {effectiveCurrentPlayer?.nickname || '玩家'}
                  </div>
                  
                  {/* 当前玩家的倒计时显示 */}
                  {isMyTurn && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg animate-pulse">
                      ⏱️ {timeLeft}秒
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
    
    {/* 王牌选择弹窗 */}
    {showKingSelector && (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
        <div className="bg-gray-800 p-6 rounded-lg shadow-2xl">
          <h3 className="text-white text-xl font-bold mb-4 text-center">选择王牌要代表的数字</h3>
          <div className="grid grid-cols-4 gap-3">
            {[2, 3, 4, 5, 6, 7, 8, 9].map(num => (
              <button
                key={num}
                onClick={() => handleKingNumberSelect(num)}
                className="w-16 h-16 bg-blue-500 hover:bg-blue-600 text-white text-2xl font-bold rounded-lg shadow-lg transition-all transform hover:scale-110"
              >
                {num}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setShowKingSelector(false)
              setSelectedKingCard(null)
            }}
            className="mt-4 w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-bold"
          >
            取消
          </button>
        </div>
      </div>
    )}
    </>
  )
}

