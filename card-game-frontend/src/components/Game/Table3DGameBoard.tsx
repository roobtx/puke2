'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import { GameState, GamePlayer, ToolCard } from '@/types/multiplayer'
import { TargetCard } from '@/types/game'
import { evaluateExpression } from '@/utils/gameLogic'
import ToolCardComponent from '@/components/Card/ToolCard'
import TargetCardComponent from '@/components/Card/TargetCard'

interface Table3DGameBoardProps {
  gameState: GameState
  currentUser: { id: number; nickname: string }
  onSubmitSolution: (expression: string, usedCardIds: number[], targetCardId: number) => void
  onPassTurn: () => void
}

export default function Table3DGameBoard({ 
  gameState, 
  currentUser, 
  onSubmitSolution,
  onPassTurn 
}: Table3DGameBoardProps) {
  const [selectedCards, setSelectedCards] = useState<ToolCard[]>([])
  const [expression, setExpression] = useState('')
  const [calcDisplay, setCalcDisplay] = useState('0')
  const [isMyTurn, setIsMyTurn] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(30)
  const [toastMessage, setToastMessage] = useState('')
  const [isDealingCards, setIsDealingCards] = useState(false)
  const [dealAnimationComplete, setDealAnimationComplete] = useState(false)

  // Convert multiplayer cards to game card types
  const convertTargetCard = (card: import('@/types/multiplayer').TargetCard): TargetCard => ({
    ...card,
    created_at: new Date().toISOString() // Add missing field
  })

  const convertToolCard = (card: import('@/types/multiplayer').ToolCard): import('@/types/game').ToolCard => ({
    ...card,
    created_at: new Date().toISOString() // Add missing field
  })

  // 获取当前用户信息 - 使用 useMemo 确保在 gameState 变化时重新计算
  const currentPlayer = useMemo(() => {
    return gameState.players.find(p => p.userId === currentUser.id) || null
  }, [gameState.players, currentUser.id])

  // Check if it's current user's turn
  useEffect(() => {
    const activePlayer = gameState.players.find(p => p.userId === gameState.currentPlayerId)
    setIsMyTurn(activePlayer?.userId === currentUser.id)
  }, [gameState.currentPlayerId, currentUser.id])

  // 监听发牌动画触发 - 改进版
  useEffect(() => {
    // 检查是否所有玩家都有手牌且有目标卡
    const allPlayersHaveCards = gameState.players.length > 0 && 
      gameState.players.every(p => p.handCards && p.handCards.length > 0)
    const hasTargetCards = gameState.targetsOnTable && gameState.targetsOnTable.length > 0
    
    if (allPlayersHaveCards && hasTargetCards && !dealAnimationComplete && !isDealingCards) {
      console.log('🎴 触发3D发牌动画 - 所有玩家都有手牌')
      setIsDealingCards(true)
      
      // 动画持续时间 - 根据卡牌数量调整
      const totalCards = gameState.players.reduce((sum, p) => sum + (p.handCards?.length || 0), 0)
      const animationDuration = Math.max(2000, totalCards * 200) // 至少2秒，每张牌加200ms
      
      setTimeout(() => {
        console.log('🎴 发牌动画完成')
        setIsDealingCards(false)
        setDealAnimationComplete(true)
      }, animationDuration)
    }
  }, [gameState.players, gameState.targetsOnTable, dealAnimationComplete, isDealingCards])

  // 调试：监听游戏状态变化，特别是 wonCards
  useEffect(() => {
    console.log('[DEBUG] Game state updated, current player wonCards:', currentPlayer?.wonCards)
    if (currentPlayer?.wonCards && currentPlayer.wonCards.length > 0) {
      console.log('[DEBUG] Current player has won cards:', currentPlayer.wonCards)
    }
  }, [gameState, currentPlayer?.wonCards])

  // Timer countdown
  useEffect(() => {
    if (!isMyTurn || gameState.gameStatus !== 'playing') return

    const timer = setInterval(() => {
      if (gameState.roundStartTime) {
        const elapsed = Date.now() - gameState.roundStartTime
        const remaining = Math.max(0, 30000 - elapsed)
        setTimeRemaining(Math.ceil(remaining / 1000))
        
        if (remaining <= 0) {
          handlePassTurn()
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [isMyTurn, gameState.roundStartTime, gameState.gameStatus])

  // 获取其他玩家的位置分配
  const getOtherPlayersPosition = () => {
    const otherPlayers = gameState.players.filter(p => p.userId !== currentUser.id)
    return {
      top: otherPlayers[0] || null,
      left: otherPlayers[1] || null, 
      right: otherPlayers[2] || null
    }
  }

  const otherPositions = getOtherPlayersPosition()

  // 获取手牌中可用的数字
  const getAvailableNumbers = () => {
    const numbers = new Set<string>()
    const playerCards = currentPlayer?.handCards || []
    
    playerCards.forEach(card => {
      if (card.is_king) {
        // 王牌可以是2-9
        for (let i = 2; i <= 9; i++) {
          numbers.add(i.toString())
        }
      } else {
        numbers.add(card.value.toString())
      }
    })
    return numbers
  }

  // 检查数字按钮是否应该启用
  const isNumberButtonEnabled = (number: string) => {
    if (!isMyTurn) return false
    const availableNumbers = getAvailableNumbers()
    return availableNumbers.has(number)
  }

  const handleCardSelect = (card: ToolCard) => {
    if (!isMyTurn) {
      toast.error('现在不是你的回合')
      return
    }

    const isSelected = selectedCards.some(c => c.id === card.id)
    
    if (isSelected) {
      // 取消选择卡牌
      setSelectedCards(prev => prev.filter(c => c.id !== card.id))
    } else {
      // 根据游戏模式限制选择数量 - 入门模式只能选2张
      const maxCards = gameState.gameMode === 'beginner' ? 2 : 3
      if (selectedCards.length < maxCards) {
        setSelectedCards(prev => [...prev, card])
        
        // 点击卡牌时，将数字输入到计算器
        const cardValue = card.is_king ? '2' : card.value.toString() // 王牌默认为2
        if (calcDisplay === '0') {
          setCalcDisplay(cardValue)
        } else {
          setCalcDisplay(prev => prev + cardValue)
        }
        
        toast.success(`选择了${card.is_king ? '王牌' : card.value}，数字已输入计算器`)
      } else {
        toast.error(`${gameState.gameMode === 'beginner' ? '入门模式' : '经典模式'}最多只能选择${maxCards}张工具牌`)
      }
    }
  }

  const handleCalcInput = (input: string) => {
    if (!isMyTurn) return

    if (input === '←') {
      if (calcDisplay.length > 1) {
        setCalcDisplay(prev => prev.slice(0, -1))
      } else {
        setCalcDisplay('0')
      }
    } else {
      if (calcDisplay === '0') {
        setCalcDisplay(input)
      } else {
        setCalcDisplay(prev => prev + input)
      }
      
      // Build expression for validation
      if (['+', '-', 'x', '÷'].includes(input)) {
        const op = input === 'x' ? '*' : input === '÷' ? '/' : input
        setExpression(prev => prev + ` ${op} `)
      } else if (['(', ')'].includes(input)) {
        // 括号直接添加，不需要空格
        setExpression(prev => prev + input)
      } else {
        setExpression(prev => prev + input)
      }
    }
  }

  // 处理出牌（原确定键逻辑）
  const handleSubmitCards = () => {
    if (!isMyTurn) return
    
    // 验证选择的卡牌数量
    const requiredCards = gameState.gameMode === 'beginner' ? 2 : 2 // 入门模式必须2张
    if (selectedCards.length !== requiredCards) {
      toast.error(`请选择${requiredCards}张工具牌`)
      return
    }
    
    if (calcDisplay !== '0') {
      // 直接使用计算器显示的结果进行匹配
      try {
        const cleanExpression = calcDisplay.replace(/x/g, '*').replace(/÷/g, '/')
        const result = eval(cleanExpression)
        
        // 验证计算器输入是否只使用手牌中的数字
        const availableNumbers = getAvailableNumbers()
        const inputNumbers = calcDisplay.match(/\d/g) || []
        const invalidNumbers = inputNumbers.filter(num => !availableNumbers.has(num))
        
        if (invalidNumbers.length > 0) {
          toast.error(`无法使用数字: ${invalidNumbers.join(', ')} - 手牌中没有这些数字`)
          return
        }
        
        // 不自动选择，提示用户点击目标卡
        toast.success(`✅ 计算完成！${calcDisplay} = ${result}，请点击对应的目标卡`)
      } catch (error) {
        toast.error('计算表达式无效')
      }
    } else {
      toast.error('请先进行计算')
    }
  }

  // 处理目标卡点击
  const handleTargetCardClick = (card: import('@/types/multiplayer').TargetCard) => {
    console.log('点击目标卡:', card);
    
    // 检查是否有选中的工具卡
    if (selectedCards.length === 0) {
      toast.error('请先选择工具卡');
      return;
    }

    // 检查计算器是否有有效输入
    if (!calcDisplay || calcDisplay === '0') {
      toast.error('请先使用计算器输入表达式');
      return;
    }

    // 验证计算器输入是否只使用手牌中的数字
    const availableNumbers = getAvailableNumbers();
    const inputNumbers = calcDisplay.match(/\d/g) || [];
    const invalidNumbers = inputNumbers.filter(num => !availableNumbers.has(num));
    
    if (invalidNumbers.length > 0) {
      toast.error(`无法使用数字: ${invalidNumbers.join(', ')} - 手牌中没有这些数字`);
      return;
    }

    try {
      // 计算表达式结果 - 支持加、减、乘和括号运算
      const cleanExpression = calcDisplay.replace(/x/g, '*');
      const result = eval(cleanExpression);
      
      // 检查结果是否匹配目标卡
      if (Math.abs(result - card.value) < 0.001) {
        toast.success(`🎉 正确！${calcDisplay} = ${result} - 获得目标卡 ${card.value}!`);
        
        // 执行出牌逻辑 - 后端会处理状态更新并通过 game_state_update 事件同步
        console.log('玩家即将获得目标卡:', card);
        toast.success(`🎉 计算正确！即将获得目标卡 ${card.value}!`);
        
        // 执行出牌逻辑
        onSubmitSolution(calcDisplay, selectedCards.map(c => c.id), card.id);

        // 重置选择状态
        setSelectedCards([]);
        setCalcDisplay('0');
        setExpression('');
      } else {
        toast.error(`❌ 错误！${calcDisplay} = ${result}，不等于目标值 ${card.value}`);
      }
    } catch (error) {
      toast.error('计算表达式无效');
    }
  };

  // 处理桌面工具卡点击
  const handleTableCardClick = (card: import('@/types/multiplayer').ToolCard) => {
    console.log('点击桌面工具卡:', card);
    
    if (!isMyTurn) {
      toast.error('现在不是你的回合');
      return;
    }
    
    // 检查计算器是否有有效输入
    if (!calcDisplay || calcDisplay === '0') {
      toast.error('请先使用计算器输入表达式');
      return;
    }

    // 验证计算器输入是否只使用手牌中的数字
    const availableNumbers = getAvailableNumbers();
    const inputNumbers = calcDisplay.match(/\d/g) || [];
    const invalidNumbers = inputNumbers.filter(num => !availableNumbers.has(num));
    
    if (invalidNumbers.length > 0) {
      toast.error(`无法使用数字: ${invalidNumbers.join(', ')} - 手牌中没有这些数字`);
      return;
    }

    try {
      // 计算表达式结果
      const cleanExpression = calcDisplay.replace(/x/g, '*').replace(/÷/g, '/');
      const result = eval(cleanExpression);
      
      // 检查结果是否匹配桌面工具卡
      const cardValue = card.is_king ? result : card.value; // 王牌可以匹配任何结果
      if (card.is_king || Math.abs(result - cardValue) < 0.001) {
        toast.success(`🎉 正确！${calcDisplay} = ${result} - 选择了桌面工具卡 ${card.is_king ? '王牌' : card.value}!`);
        
        // 将桌面卡添加到选中的卡牌中
        setSelectedCards(prev => [...prev, card]);
        
        // 将桌面卡的数字输入到计算器（用于进一步计算）
        const newValue = card.is_king ? result.toString() : card.value.toString();
        if (calcDisplay === '0') {
          setCalcDisplay(newValue);
        } else {
          // 如果当前已有计算结果，可以继续运算
          setCalcDisplay(prev => prev + newValue);
        }
        
        toast('桌面工具卡已添加到选择中，可继续计算或点击目标卡完成回合', {
          icon: 'ℹ️',
          duration: 3000
        });
      } else {
        toast.error(`❌ 错误！${calcDisplay} = ${result}，不匹配工具卡值 ${card.value}`);
      }
    } catch (error) {
      toast.error('计算表达式无效');
    }
  };

  // 处理提示功能
  const handleHint = () => {
    console.log('handleHint: isMyTurn =', isMyTurn);
    console.log('handleHint: currentUser =', currentUser);
    console.log('handleHint: gameState.players =', gameState.players);
    
    if (!isMyTurn) {
      toast.error('现在不是你的回合');
      return;
    }

    // 使用组件级别的 currentPlayer
    console.log('handleHint: currentPlayer =', currentPlayer);
    console.log('handleHint: currentPlayer.handCards =', currentPlayer?.handCards);
    
    if (!currentPlayer?.handCards || currentPlayer.handCards.length === 0) {
      toast.error('你没有手牌');
      return;
    }

    // 获取目标卡
    const targets = gameState.targetsOnTable || [];
    if (targets.length === 0) {
      toast.error('没有可用的目标卡');
      return;
    }

    // 简单的提示算法：找到最容易计算的组合
    const handNumbers = currentPlayer.handCards.map(card => 
      card.is_king ? [2, 3, 4, 5, 6, 7, 8, 9] : [card.value]
    ).flat();

    // 查找最简单的加法组合
    for (const target of targets) {
      for (let i = 0; i < handNumbers.length; i++) {
        for (let j = i + 1; j < handNumbers.length; j++) {
          if (handNumbers[i] + handNumbers[j] === target.value) {
            toast.success(`💡 提示：试试 ${handNumbers[i]} + ${handNumbers[j]} = ${target.value}`);
            return;
          }
          if (handNumbers[i] * handNumbers[j] === target.value) {
            toast.success(`💡 提示：试试 ${handNumbers[i]} × ${handNumbers[j]} = ${target.value}`);
            return;
          }
          if (Math.abs(handNumbers[i] - handNumbers[j]) === target.value) {
            const larger = Math.max(handNumbers[i], handNumbers[j]);
            const smaller = Math.min(handNumbers[i], handNumbers[j]);
            toast.success(`💡 提示：试试 ${larger} - ${smaller} = ${target.value}`);
            return;
          }
        }
      }
    }

    toast('💡 提示：尝试使用加法、减法或乘法组合你的手牌', {
      icon: 'ℹ️',
      duration: 3000
    });
  };

  const handlePassTurn = () => {
    console.log('Table3DGameBoard: handlePassTurn called');
    console.log('Table3DGameBoard: isMyTurn =', isMyTurn);
    console.log('Table3DGameBoard: onPassTurn function =', typeof onPassTurn);
    
    if (!isMyTurn) {
      console.log('Table3DGameBoard: Not my turn, returning');
      return
    }
    
    console.log('Table3DGameBoard: Calling onPassTurn()');
    onPassTurn()
    setSelectedCards([])
    setCalcDisplay('0')
    setExpression('')
  }

  // 3D发牌动画组件 - 参考fapai2.html
  const DealingAnimation = ({ players }: { players: GamePlayer[] }) => {
    // 为每个玩家的卡牌创建动画
    const dealingCards = players.flatMap((player, playerIndex) => 
      (player.handCards || []).map((card, cardIndex) => ({
        card,
        player,
        playerIndex,
        cardIndex,
        dealIndex: playerIndex * 4 + cardIndex // 总体发牌序号
      }))
    )

    // 根据玩家位置确定发牌目标
    const getPlayerPosition = (playerIndex: number) => {
      switch (playerIndex % 4) {
        case 0: return 'bottom' // 当前玩家
        case 1: return 'right'
        case 2: return 'top' 
        case 3: return 'left'
        default: return 'bottom'
      }
    }

    // 获取目标位置的transform
    const getTargetTransform = (position: string, offset: number = 0) => {
      const baseOffset = offset * 15 // 卡牌间距
      switch (position) {
        case 'bottom':
          return `translateY(280px) translateZ(150px) rotateX(-35deg) rotateZ(${-5 + offset * 2}deg) translateX(${baseOffset}px)`
        case 'right':
          return `translateX(280px) rotateZ(90deg) translateY(${baseOffset}px) translateZ(2px)`
        case 'top':
          return `translateY(-220px) rotateZ(180deg) translateX(${-baseOffset}px) translateZ(2px)`
        case 'left':
          return `translateX(-280px) rotateZ(-90deg) translateY(${baseOffset}px) translateZ(2px)`
        default:
          return 'translateY(280px) translateZ(150px)'
      }
    }

    return (
      <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
        {/* 牌堆中心 */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          {dealingCards.map(({ card, player, playerIndex, cardIndex, dealIndex }) => {
            const position = getPlayerPosition(playerIndex)
            const delay = dealIndex * 0.15 // 每张牌延迟150ms
            
            return (
              <motion.div
                key={`dealing-${player.userId}-${card.id}`}
                className="absolute w-20 h-28"
                initial={{
                  x: 0,
                  y: 0,
                  z: 5 + dealIndex * 2, // 牌堆效果
                  rotateX: 0,
                  rotateY: 0,
                  rotateZ: 0,
                  scale: 0.8,
                  opacity: 1
                }}
                animate={{
                  x: 0,
                  y: 0,
                  z: 200,
                  rotateX: 0,
                  rotateY: 0, 
                  rotateZ: 0,
                  scale: 1,
                  opacity: 1
                }}
                transition={{
                  duration: 0.4,
                  delay: delay,
                  ease: "easeOut"
                }}
                style={{
                  transformStyle: 'preserve-3d'
                }}
              >
                <motion.div
                  className="w-full h-full"
                  animate={{
                    transform: getTargetTransform(position, cardIndex)
                  }}
                  transition={{
                    duration: 0.6,
                    delay: delay + 0.3,
                    ease: [0.3, 1, 0.4, 1]
                  }}
                >
                  <ToolCardComponent 
                    card={convertToolCard(card)}
                    size="lg"
                    className="shadow-lg border-2 border-white/20"
                  />
                </motion.div>
              </motion.div>
            )
          })}
        </div>
      </div>
    )
  }

  // 玩家头像组件，包含手牌显示
  const PlayerAvatarWithCards = ({ player, position }: { player: GamePlayer | null, position: string }) => {
    if (!player) return null

    const isCurrentPlayer = player.userId === gameState.currentPlayerId
    const handCards = player.handCards || []

    // 根据位置确定卡牌排列方向
    const getCardLayout = (position: string) => {
      switch (position) {
        case 'top':
          return 'flex-row' // 水平排列
        case 'bottom':
          return 'flex-row' // 水平排列
        case 'left':
          return 'flex-col' // 垂直排列
        case 'right':
          return 'flex-col' // 垂直排列
        default:
          return 'flex-row'
      }
    }

    // 根据位置确定卡牌相对于头像的位置
    const getCardsPosition = (position: string) => {
      switch (position) {
        case 'top':
          return 'mt-2' // 卡牌在头像下方
        case 'bottom':
          return '-mt-16' // 卡牌在头像上方
        case 'left':
          return 'ml-16' // 卡牌在头像右侧
        case 'right':
          return '-ml-16' // 卡牌在头像左侧
        default:
          return 'mt-2'
      }
    }

    return (
      <div className={`absolute flex flex-col items-center z-20 ${
        position === 'top' ? '-top-12 left-1/2 -translate-x-1/2' : 
        position === 'left' ? 'left-4 top-1/2 -translate-y-1/2' :
        position === 'right' ? 'right-4 top-1/2 -translate-y-1/2' :
        'bottom-4 left-1/2 -translate-x-1/2'
      }`}>
        {/* 玩家头像 */}
        <div className="relative">
          <img 
            alt={`${player.nickname} avatar`}
            className={`w-14 h-14 rounded-full border-2 object-cover ${
              isCurrentPlayer ? 'border-yellow-400 ring-2 ring-yellow-200' : 'border-gray-300'
            }`}
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(player.nickname)}&background=random&color=fff`}
          />
          {isCurrentPlayer && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <div className="text-xs font-bold">▶</div>
            </div>
          )}
        </div>
        
        {/* 玩家信息 */}
        <div className="mt-1 px-2 py-1 bg-black bg-opacity-60 rounded text-white text-xs font-medium">
          {player.nickname}
        </div>
        <div className="text-yellow-300 text-xs mt-1">
          分数: {player.score}
        </div>

        {/* 玩家手牌 - 显示在头像旁边 */}
        {handCards.length > 0 && (
          <div className={`${getCardsPosition(position)} flex ${getCardLayout(position)} gap-1 items-center justify-center`}>
            {handCards.map((card, cardIndex) => (
              <motion.div
                key={`${player.userId}-${card.id}`}
                className="relative"
                initial={isDealingCards ? { 
                  scale: 0.8,
                  x: 0,
                  y: -100,
                  opacity: 0,
                  rotateX: 180
                } : { scale: 1, opacity: 1 }}
                animate={isDealingCards ? {
                  scale: 1,
                  x: 0,
                  y: 0, 
                  opacity: 1,
                  rotateX: 0
                } : { scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.8,
                  delay: cardIndex * 0.2,
                  ease: "easeOut"
                }}
              >
                <div
                  className="w-40 h-56 cursor-pointer transform transition-all hover:scale-105 hover:-translate-y-1"
                  onClick={() => handleTableCardClick(card)}
                >
                  <ToolCardComponent 
                    card={convertToolCard(card)}
                    size="lg"
                    className="shadow-lg"
                  />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col text-white overflow-hidden relative" 
         style={{
           background: `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="wood" cx="50%" cy="50%"><stop offset="0%" style="stop-color:%23CD853F"/><stop offset="100%" style="stop-color:%238B4513"/></radialGradient></defs><rect width="100" height="100" fill="url(%23wood)"/></svg>') center center fixed`,
           backgroundSize: 'cover'
         }}>
      
      {/* Header */}
      <header className="p-2 flex justify-between items-center z-10">
        <div className="flex items-center space-x-2">
          <button className="bg-gray-800 bg-opacity-50 p-2 rounded-full">
            <span className="material-icons text-xl">settings</span>
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-gray-800 bg-opacity-50 p-2 rounded-lg flex items-center space-x-1">
            <span className="text-yellow-400">🪙</span>
            <span>回合 {gameState.currentRound}</span>
          </div>
          <div className="bg-gray-800 bg-opacity-50 p-2 rounded-lg flex items-center space-x-1">
            <span className="text-red-500">❤️</span>
            <span>{gameState.players.length}/4</span>
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-grow flex flex-col justify-center items-center relative">
        {/* 3D Game Table with Perspective */}
        <div 
          className="game-table-container"
          style={{
            perspective: '1500px',
            perspectiveOrigin: 'center center'
          }}
        >
          <div 
            className="game-table"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'rotateX(25deg)'
            }}
          >
            {/* Table surface with felt - 3D发牌动画舞台 */}
            <div 
              className="absolute inset-4 bg-green-800 rounded-lg shadow-inner flex items-center justify-center"
              style={{
                perspective: '2000px',
                transformStyle: 'preserve-3d'
              }}
            >
              {/* 发牌动画 */}
              {isDealingCards && (
                <DealingAnimation players={gameState.players} />
              )}
              
              {/* 等待发牌提示 */}
              {gameState.players.every(p => !p.handCards || p.handCards.length === 0) && !isDealingCards && (
                <div className="text-center">
                  <div className="text-4xl mb-2">🃏</div>
                  <div className="text-white text-sm">等待发牌...</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 所有玩家头像和手牌 - 显示在牌桌周围 */}
        <PlayerAvatarWithCards player={otherPositions.top} position="top" />
        <PlayerAvatarWithCards player={otherPositions.left} position="left" />
        <PlayerAvatarWithCards player={otherPositions.right} position="right" />
        {/* 移除bottom位置避免与footer重复显示 */}

        {/* Target Cards in Center */}
        {gameState.targetsOnTable && gameState.targetsOnTable.length > 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
               style={{
                 perspective: '800px',
                 perspectiveOrigin: 'center bottom',
                 transformStyle: 'preserve-3d'
               }}>
            <div className="flex space-x-4 justify-center items-center px-8" 
                 style={{
                   transform: 'rotateX(45deg) translateZ(-20px)',
                   transformStyle: 'preserve-3d'
                 }}>
              {gameState.targetsOnTable.slice(0, 4).map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={isDealingCards ? { 
                    scale: 0.8, 
                    rotate: 0,
                    x: 0,
                    y: 0,
                    z: 5,
                    opacity: 0
                  } : { scale: 0, rotate: -180 }}
                  animate={isDealingCards ? {
                    scale: 1,
                    rotate: index * 3 - 4.5, // 轻微旋转保持自然感
                    x: 0, // 不额外偏移，让flex布局处理间距
                    y: index * -1, // 很小的垂直错位
                    z: index * 0.5, // 轻微的高度差
                    opacity: 1
                  } : { scale: 1, rotate: index * 2 - 3 }}
                  transition={isDealingCards ? { 
                    delay: 0.3 + index * 0.15,
                    duration: 0.6,
                    ease: "easeOut"
                  } : { delay: index * 0.1 }}
                  className="transform hover:scale-110 cursor-pointer"
                  style={{
                    filter: `drop-shadow(0 ${6 + index * 2}px ${12 + index * 2}px rgba(0,0,0,0.4)) drop-shadow(0 2px 4px rgba(0,0,0,0.2))`,
                    transformStyle: 'preserve-3d'
                  }}
                  onClick={() => handleTargetCardClick(card)}
                >
                  <TargetCardComponent
                    card={convertTargetCard(card)}
                    isHighlighted={isMyTurn && (() => {
                      try {
                        const cleanExpression = calcDisplay.replace(/x/g, '*').replace(/÷/g, '/')
                        const result = eval(cleanExpression)
                        return Math.abs(result - card.value) < 0.001
                      } catch {
                        return false
                      }
                    })()}
                    size="md"
                    showTooltip
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Current Turn Indicator */}
        {gameState.gameStatus === 'playing' && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 z-20">
            <div className={`px-4 py-2 rounded-full shadow-lg ${
              isMyTurn ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'
            }`}>
              {isMyTurn ? '🎯 你的回合' : `等待 ${gameState.players.find(p => p.userId === gameState.currentPlayerId)?.nickname}`}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Panel - Player Cards and Calculator */}
      <footer className="flex flex-col items-center z-10 w-full">
        {/* My Cards - 更大的手牌显示 */}
        <div className="w-full px-4 flex justify-center items-end mb-4 h-48">
          <div className="flex items-center justify-center space-x-6">
            {(() => {
              const playerCards = currentPlayer?.handCards || []
              return playerCards.slice(0, 5).map((card, index) => (
              <motion.div
                key={card.id}
                initial={isDealingCards ? { 
                  x: 0, 
                  y: -200,
                  z: 0,
                  rotateX: 0,
                  opacity: 1,
                  scale: 0.8
                } : { y: 100, opacity: 0 }}
                animate={isDealingCards ? {
                  x: (index - 2) * 20, // 扇形排列
                  y: 0,
                  z: 10,
                  rotateX: -15,
                  opacity: 1,
                  scale: 1
                } : { y: 0, opacity: 1 }}
                transition={isDealingCards ? { 
                  delay: index * 0.2,
                  duration: 0.8,
                  ease: [0.3, 1, 0.4, 1] // cubic-bezier缓动
                } : { delay: index * 0.1 }}
                className={`transform transition-all duration-200 ${
                  selectedCards.some(c => c.id === card.id) 
                    ? 'scale-125 -translate-y-6 shadow-2xl ring-4 ring-yellow-400' 
                    : 'hover:scale-110 hover:-translate-y-3 hover:shadow-lg'
                } ${!isMyTurn ? 'opacity-50' : 'cursor-pointer'}`}
                onClick={() => handleCardSelect(card)}
              >
                <ToolCardComponent
                  card={convertToolCard(card)}
                  isSelected={selectedCards.some(c => c.id === card.id)}
                  isDisabled={false} // 根据guize9.md规则：允许轮到的玩家点击所有玩家的工具牌
                  size="lg"
                  className="player-card transform scale-150"
                />
                {/* 卡牌数值提示 */}
                <div className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                  {card.is_king ? '👑' : card.value}
                </div>
              </motion.div>
            ))
            })()}
          </div>
        </div>

        {/* Wood Calculator Panel */}
        <div className="w-full max-w-sm p-2 rounded-t-xl" 
             style={{ 
               background: 'linear-gradient(to top, #8B4513, #A0522D)', 
               boxShadow: '0 -5px 15px rgba(0,0,0,0.5)' 
             }}>
          <div className="p-3 rounded-lg shadow-inner" style={{ backgroundColor: '#4a3a2a' }}>
            {/* Calculator Display */}
            <div className="text-right p-2 rounded text-black text-2xl font-mono mb-3 shadow-inner"
                 style={{ backgroundColor: '#8c785d' }}>
              <span>{calcDisplay}</span>
            </div>
            
            {/* Calculator Buttons - 单排布局 */}
            <div className="flex gap-2 text-white justify-center">
              {['←', '+', '-', 'x', '÷', '(', ')'].map((btn) => (
                <button
                  key={btn}
                  onClick={() => handleCalcInput(btn)}
                  disabled={!isMyTurn}
                  className={`rounded-md px-3 py-2 text-lg font-bold transition-colors min-w-[48px] ${
                    ['←'].includes(btn)
                      ? (isMyTurn ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-600')
                      : ['(', ')'].includes(btn)
                        ? (isMyTurn ? 'bg-purple-600 hover:bg-purple-500' : 'bg-gray-600')
                        : (isMyTurn ? 'bg-amber-700 hover:bg-amber-600' : 'bg-gray-600')
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {btn}
                </button>
              ))}
            </div>
            
            {/* 提示信息 */}
            <div className="mt-3 text-center text-amber-100 text-sm">
              💡 点击手牌输入数字，支持 +、-、× 和括号运算
            </div>
          </div>
        </div>

        {/* Player Info and Controls */}
        <div className="flex items-center justify-center w-full px-4 py-2 bg-black bg-opacity-30">
          <div className="flex items-center space-x-4 relative mr-auto">
            {/* 移除重复的头像，只保留玩家信息 */}
            <div>
              <div className="text-white font-bold">{currentUser.nickname}</div>
              <div className="flex items-center text-yellow-300">
                <span>🪙</span>
                <span>{currentPlayer?.score || 0}</span>
              </div>
            </div>
            
            {/* 获胜的目标牌显示 */}
            {currentPlayer?.wonCards && currentPlayer.wonCards.length > 0 && (
              <div className="flex items-center space-x-1">
                <span className="text-gray-300 text-sm">获得:</span>
                <div className="flex -space-x-2">
                  {currentPlayer.wonCards.slice(0, 3).map((card, index) => (
                    <div key={index} className="w-10 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded border-2 border-green-400 text-xs flex items-center justify-center text-white font-bold shadow-lg">
                      {card.value}
                    </div>
                  ))}
                  {currentPlayer.wonCards.length > 3 && (
                    <div className="w-10 h-14 bg-gradient-to-br from-green-600 to-green-700 rounded border-2 border-green-500 text-xs flex items-center justify-center text-white font-bold shadow-lg">
                      +{currentPlayer.wonCards.length - 3}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleSubmitCards}
              disabled={!isMyTurn || selectedCards.length === 0 || calcDisplay === '0'}
              className="bg-green-600 text-white font-bold py-2 px-6 rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              出牌
            </button>
            <button 
              onClick={handleHint}
              disabled={!isMyTurn}
              className="bg-gray-500 text-white font-bold py-2 px-6 rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600 transition-colors"
            >
              提示
            </button>
            <button 
              onClick={handlePassTurn}
              disabled={!isMyTurn}
              className="bg-red-500 text-white font-bold py-2 px-6 rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              跳过
            </button>
          </div>
        </div>
      </footer>

      <style jsx>{`
        .game-table-container {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -35%) perspective(800px) rotateX(55deg);
          width: 90vw;
          height: 90vw;
          max-width: 400px;
          max-height: 400px;
        }
        
        .game-table {
          width: 100%;
          height: 100%;
          background: linear-gradient(to right, #A0522D, #8B4513, #A0522D);
          border-radius: 10%;
          box-shadow: 0 5px 10px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0, 0, 0, 0.7);
          position: relative;
        }
        
        .player-card {
          margin-right: -32px;
          transform-origin: bottom center;
        }
        
        .avatar-label {
          position: absolute;
          bottom: -10px;
          left: 50%;
          transform: translateX(-50%);
          background-color: rgba(0, 0, 0, 0.6);
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          white-space: nowrap;
        }
      `}</style>
    </div>
  )
}