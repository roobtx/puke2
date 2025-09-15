'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'
import { toast, Toaster } from 'react-hot-toast'
import { useGameSocket } from '@/hooks/useGameSocket'
import MobileDDZGameBoard from '@/components/Game/MobileDDZGameBoard'
// DebugHUD 移除：上线版本不显示调试 HUD

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

export default function MultiplayerGamePage() {
  const router = useRouter()
  const params = useParams()
  const roomCode = params.roomCode as string
  
  // 用户信息：从 sessionStorage 或后端会话恢复
  const [user, setUser] = useState<{ id: number; nickname: string } | null>(null)
  useEffect(() => {
    const init = async () => {
      // 优先使用 lobby 写入的 sessionStorage 数据
      const stored = typeof window !== 'undefined' ? sessionStorage.getItem('gameUser') : null
      if (stored) {
        try {
          const u = JSON.parse(stored)
          if (u?.id && u?.nickname) {
            setUser({ id: u.id, nickname: u.nickname })
            return
          }
        } catch {}
      }
      // 兜底：从后端会话检查
      try {
        const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
        const data = await res.json()
        if (data?.authenticated && data.user) {
          const u = { id: data.user.id, nickname: data.user.nickname || data.user.username || `玩家${data.user.id}` }
          sessionStorage.setItem('gameUser', JSON.stringify(u))
          setUser(u)
        } else {
          router.push('/login')
        }
      } catch {
        router.push('/login')
      }
    }
    init()
  }, [router])

  const [isInitializing, setIsInitializing] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  
  // 记录页面加载时间 - 修复：移到useEffect之前定义
  const [pageLoadTime] = useState(Date.now())

  const gameSocket = useGameSocket({ userId: user?.id || 0, nickname: user?.nickname || '' })

  // 初始化时自动加入房间 - 使用 ref 防止重复尝试
  const [hasTriedJoining, setHasTriedJoining] = useState(false)
  
  useEffect(() => {
    console.log(`[GAME] 检查游戏页面状态 - 房间代码: ${roomCode}`)
    console.log(`[GAME] WebSocket连接状态:`, gameSocket.isConnected)
    console.log(`[GAME] 当前房间:`, gameSocket.currentRoom)
    console.log(`[GAME] 游戏状态:`, gameSocket.gameState)
    
    if (!roomCode || !gameSocket.isConnected || !user) {
      console.log(`[GAME] 等待连接建立...`)
      return
    }
    
    setIsInitializing(false)
    setConnectionError(null)
    
    // 如果有游戏状态，直接显示游戏界面
    if (gameSocket.gameState && gameSocket.gameState.roomCode === roomCode) {
      console.log(`[GAME] 检测到游戏状态，显示游戏界面`)
      return
    }
    
    // 如果在正确的房间中，无论是否有游戏状态都显示界面
    if (gameSocket.currentRoom?.room_code === roomCode) {
      console.log(`[GAME] 在正确房间中，显示游戏界面`)
      return
    }
    
    // 尝试加入房间 (修复核心bug: 之前只是恢复状态，没有加入房间)
    if (!hasTriedJoining && gameSocket.joinRoom) {
      console.log(`[GAME] 尝试加入房间: ${roomCode}`)
      setHasTriedJoining(true)
      
      gameSocket.joinRoom(roomCode).then((result) => {
        if (result.success) {
          console.log(`[GAME] 成功加入房间: ${roomCode}`)
          toast.success(`进入游戏房间: ${roomCode}`)
        } else {
          console.log(`[GAME] 加入房间失败:`, result.error)
          // 加入失败时尝试恢复游戏状态作为备用方案
          if (gameSocket.restoreGameState) {
            console.log(`[GAME] 尝试恢复已有游戏状态`)
            gameSocket.restoreGameState()
          } else {
            toast.error(result.error || '无法加入房间')
          }
        }
      }).catch((error) => {
        console.error(`[GAME] 加入房间异常:`, error)
        toast.error('网络异常，无法加入房间')
      })
    }
    
    // 🔧 修复核心BUG: 游戏进行时掉线应该重连，不应该强制返回大厅
    const waitTime = Date.now() - pageLoadTime
    if (waitTime < 10000) { // 延长等待时间到10秒
      console.log(`[GAME] 等待WebSocket状态同步... (${waitTime}ms)`)
      return
    }
    
    // 🚨 完全禁用自动跳转 - 让玩家手动选择
    // 任何情况下都不自动跳转到lobby，避免游戏进行中的意外跳转
    console.log(`[GAME] 等待超时，显示连接状态但不强制跳转`)
    if (!gameSocket.gameState && !gameSocket.currentRoom) {
      console.log(`[GAME] 无游戏状态，显示连接选项`)
      setConnectionError('无法连接到游戏房间，请手动选择操作')
    } else {
      console.log(`[GAME] 检测到游戏状态，尝试保持连接...`)
      setConnectionError('连接异常，正在尝试重连...')
    }
    // 🔒 完全禁用自动router.push，让用户主动选择
    
  }, [roomCode, gameSocket.isConnected, gameSocket.gameState, gameSocket.currentRoom, gameSocket.joinRoom, gameSocket.restoreGameState, hasTriedJoining, router])

  // 游戏事件处理
  const handlePlayerJoined = useCallback((data: any) => {
    toast.success(`${data.player.nickname} 加入了游戏`)
  }, [])

  const handlePlayerLeft = useCallback((data: any) => {
    toast(`${data.message}`, { icon: '👋' })
  }, [])

  const handleError = useCallback((data: any) => {
    toast.error(data.message)
  }, [])

  const handleCardsDealt = useCallback((data: any) => {
    toast.success(data.message)
  }, [])

  const handleAnswerResult = useCallback((data: any) => {
    if (data.isCorrect) {
      toast.success(`${data.player} 答对了！得分: ${data.score}`)
    } else {
      toast.error(`${data.player} 答错了`)
    }
  }, [])

  const handleGameFinished = useCallback((data: any) => {
    toast.success(`🎉 游戏结束！获胜者：${data.winner}`)
    
    // 显示最终得分
    if (data.finalScores && data.finalScores.length > 0) {
      console.log('最终得分:', data.finalScores)
    }
    
    // 🔧 修复: 不自动返回大厅，让玩家自主选择
    // 显示游戏结束提示，但保持在游戏页面
    toast(`游戏已结束，可以选择离开房间或等待下一局`, {
      duration: 8000,
      icon: '🎮'
    })
    
    // 不再自动跳转，让玩家主动选择
    // setTimeout(() => {
    //   router.push('/multiplayer/lobby')
    // }, 5000)
  }, [])

  const handleRoundTimeout = useCallback((data: any) => {
    toast.error(`${data.player} 回合超时！`)
  }, [])

  const handleNewRoundStarted = useCallback((data: any) => {
    // ✨ 修复：处理guize.md新一轮事件中的round字段缺失问题
    if (data.round !== undefined) {
      toast(`第 ${data.round} 轮开始！`, {
        icon: '🎮',
        duration: 3000
      })
    } else if (data.message) {
      // guize.md新一轮消息
      toast(data.message, {
        icon: '🔄',
        duration: 4000
      })
    } else {
      toast('新一轮开始！', {
        icon: '🎮',
        duration: 3000
      })
    }
  }, [])

  // 🔧 新增：处理玩家断线事件
  const handlePlayerDisconnected = useCallback((data: any) => {
    toast(`${data.player.nickname} 连接中断，正在等待重连...`, {
      icon: '🔄',
      duration: 5000
    })
  }, [])

  // 🔧 新增：处理玩家重连事件
  const handlePlayerReconnected = useCallback((data: any) => {
    toast.success(`${data.player.nickname} 重新连接成功！`, {
      icon: '🎉',
      duration: 3000
    })
  }, [])

  useEffect(() => {
    // 注册游戏相关事件监听器
    const unsubscribePlayerJoined = gameSocket.onPlayerJoined(handlePlayerJoined)
    const unsubscribePlayerLeft = gameSocket.onPlayerLeft(handlePlayerLeft)
    const unsubscribeError = gameSocket.onError(handleError)
    const unsubscribeCardsDealt = gameSocket.onCardsDealt(handleCardsDealt)
    const unsubscribeGameFinished = gameSocket.onGameFinished(handleGameFinished)
    
    // 监听答案结果
    const unsubscribeAnswerResult = gameSocket.socket?.on('answer_result', handleAnswerResult) || (() => {})
    const unsubscribeRoundTimeout = gameSocket.socket?.on('round_timeout', handleRoundTimeout) || (() => {})
    const unsubscribeNewRound = gameSocket.socket?.on('new_round_started', handleNewRoundStarted) || (() => {})
    
    // 🔧 新增：监听断线和重连事件
    const unsubscribePlayerDisconnected = gameSocket.socket?.on('player_disconnected', handlePlayerDisconnected) || (() => {})
    const unsubscribePlayerReconnected = gameSocket.socket?.on('player_reconnected', handlePlayerReconnected) || (() => {})

    return () => {
      unsubscribePlayerJoined()
      unsubscribePlayerLeft()
      unsubscribeError()
      unsubscribeCardsDealt()
      unsubscribeGameFinished()
      
      // 清理直接的socket事件监听
      if (gameSocket.socket) {
        gameSocket.socket.off('answer_result', handleAnswerResult)
        gameSocket.socket.off('round_timeout', handleRoundTimeout) 
        gameSocket.socket.off('new_round_started', handleNewRoundStarted)
        gameSocket.socket.off('player_disconnected', handlePlayerDisconnected)
        gameSocket.socket.off('player_reconnected', handlePlayerReconnected)
      }
    }
  }, [
    handlePlayerJoined, 
    handlePlayerLeft, 
    handleError, 
    handleCardsDealt, 
    handleGameFinished,
    handleAnswerResult,
    handleRoundTimeout,
    handleNewRoundStarted,
    handlePlayerDisconnected,
    handlePlayerReconnected,
    gameSocket.socket
  ])

  // 提交解答 - 更新为适配DDZStyleGameBoard的接口
  const handleSubmitAnswer = async (expression: string, targetCards: any[], usedCardIds?: number[]) => {
    console.log('提交解答:', { expression, targetCards, usedCardIds })
    
    if (targetCards.length === 0) {
      toast.error('请选择目标牌')
      return
    }
    
    // 🔧 修复：从expression解析使用的工具牌ID
    const extractUsedCardIds = () => {
      if (usedCardIds && usedCardIds.length > 0) {
        return usedCardIds // 如果GameBoard传递了具体的ID，使用它们
      }
      
      // 否则从当前游戏状态推断使用的工具牌
      const gameState = gameSocket.gameState
      if (gameState) {
        const allCards: any[] = []
        
        // 收集所有可用的工具牌
        gameState.players?.forEach(player => {
          if (player.handCards) {
            allCards.push(...player.handCards)
          }
        })
        
        if (gameState.toolsOnTable) {
          allCards.push(...gameState.toolsOnTable)
        }
        
        // 🔧 修复：从表达式中提取数字和王牌
        const tokens = expression.split(/\s*[+\-×÷*/]\s*/)  // 按运算符分割
        console.log('[DEBUG] 从表达式提取的tokens:', tokens)
        console.log('[DEBUG] 可用工具牌:', allCards.map(c => `${c.id}:${c.value}:${c.is_king ? 'K' : 'N'}`))
        
        // 尝试匹配tokens到工具牌ID
        const matchedCardIds: number[] = []
        tokens.forEach(token => {
          const trimmedToken = token.trim()
          
          if (trimmedToken === 'K') {
            // 处理王牌
            const kingCard = allCards.find(card => 
              card.is_king && !matchedCardIds.includes(card.id)
            )
            if (kingCard) {
              matchedCardIds.push(kingCard.id)
              console.log('[DEBUG] 匹配王牌:', kingCard.id)
            }
          } else {
            // 处理普通数字牌
            const num = Number(trimmedToken)
            if (!isNaN(num)) {
              const matchingCard = allCards.find(card => 
                card.value === num && !card.is_king && !matchedCardIds.includes(card.id)
              )
              if (matchingCard) {
                matchedCardIds.push(matchingCard.id)
                console.log('[DEBUG] 匹配数字牌:', matchingCard.id, '值:', num)
              }
            }
          }
        })
        
        console.log('[DEBUG] 匹配到的工具牌ID:', matchedCardIds)
        return matchedCardIds
      }
      
      return []
    }
    
    const finalUsedCardIds = extractUsedCardIds()
    console.log('[DEBUG] 最终使用的工具牌ID:', finalUsedCardIds)
    
    try {
      // 调用WebSocket提交解答的方法
      const result = await gameSocket.submitAnswer({
        userId: mockUser.id,
        expression,
        usedCardIds: finalUsedCardIds, // 🔧 修复：传递实际使用的工具牌ID
        targetCardId: targetCards[0].id, // 使用第一个目标牌
        roomCode: roomCode
      })
      
      if (result.success) {
        toast.success(`🎉 解答正确！获得目标卡！`)
        console.log('解答结果:', result.result)
      } else {
        toast.error(result.error || '提交解答失败')
      }
    } catch (error) {
      console.error('提交解答失败:', error)
      toast.error('提交解答失败')
    }
  }

  // 跳过回合
  const handlePassTurn = async () => {
    console.log('GamePage: handlePassTurn called')
    console.log('GamePage: isConnected:', gameSocket.isConnected)
    console.log('GamePage: socket:', gameSocket.socket)
    try {
      const result = await gameSocket.passTurn()
      console.log('GamePage: passTurn result:', result)
      if (result.success) {
        toast.success('已跳过当前回合')
      } else {
        toast.error(result.error || '跳过回合失败')
      }
    } catch (error) {
      console.error('跳过回合失败:', error)
      toast.error('跳过回合失败')
    }
  }

  // 🔧 修复离开游戏 - 给用户选择权，不强制跳转
  const handleLeaveGame = async (forceRedirect: boolean = false) => {
    try {
      await gameSocket.leaveRoom()
      if (forceRedirect) {
        router.push('/multiplayer/lobby')
        toast.success('已离开游戏')
      } else {
        toast.success('已离开游戏，可以手动返回大厅', { duration: 5000 })
        console.log('[GAME] 玩家主动离开，但保持在页面让用户选择')
      }
    } catch (error) {
      console.error('离开游戏失败:', error)
      // 🚨 重要修复：即使离开失败也不强制跳转，让用户选择
      if (forceRedirect) {
        router.push('/multiplayer/lobby')
        toast.error('离开游戏失败，但已返回大厅')
      } else {
        toast.error('离开游戏失败，请检查网络连接', { duration: 5000 })
        console.log('[GAME] 离开游戏失败，保持在页面等用户操作')
      }
    }
  }

  // 加载中状态 - 只在真正需要等待时显示
  if (isInitializing && !gameSocket.isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        <Toaster position="top-center" />
        
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-xl shadow-lg p-8 text-center"
            >
              <div className="text-6xl mb-4">⏳</div>
              <h2 className="text-2xl font-bold text-gray-700 mb-4">
                {isInitializing ? '正在连接游戏房间...' : '正在连接服务器...'}
              </h2>
              <p className="text-gray-600 mb-6">
                房间号: {roomCode}
              </p>
              <div className="space-y-3">
                <Link href="/multiplayer/lobby" className="btn-secondary w-full">
                  返回大厅
                </Link>
                <Link href="/" className="btn-outline w-full">
                  返回首页
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    )
  }

  // 🔧 改进连接错误状态 - 游戏进行时提供重连选项
  if (connectionError) {
    const hasGameState = gameSocket.gameState || gameSocket.currentRoom
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        <Toaster position="top-center" />
        
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-xl shadow-lg p-8 text-center"
            >
              <div className="text-6xl mb-4">{hasGameState ? '🔄' : '❌'}</div>
              <h2 className="text-2xl font-bold text-orange-600 mb-4">
                {hasGameState ? '正在重连' : '连接失败'}
              </h2>
              <p className="text-gray-600 mb-2">
                房间号: {roomCode}
              </p>
              <p className="text-gray-600 mb-6">
                {connectionError}
              </p>
              
              {hasGameState && (
                <div className="bg-blue-50 rounded-lg p-4 mb-6">
                  <p className="text-blue-700 text-sm font-medium">
                    🎮 检测到游戏正在进行，尝试重新连接中...
                  </p>
                </div>
              )}
              
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setConnectionError(null)
                    setHasTriedJoining(false)
                    window.location.reload()
                  }}
                  className="btn-primary w-full"
                >
                  🔄 重新连接
                </button>
                
                {hasGameState ? (
                  <button
                    onClick={() => setConnectionError(null)}
                    className="btn-secondary w-full"
                  >
                    ⏳ 继续等待连接
                  </button>
                ) : (
                  <Link href="/multiplayer/lobby" className="btn-secondary w-full">
                    返回大厅
                  </Link>
                )}
                
                <button
                  onClick={() => handleLeaveGame(false)}
                  className="btn-outline w-full text-red-600 border-red-300 hover:bg-red-50"
                >
                  🚪 离开游戏 (不跳转)
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    )
  }

  // DEBUG: 添加调试信息
  console.log('[DEBUG] 渲染判断:', {
    hasGameState: !!gameSocket.gameState,
    gameState: gameSocket.gameState,
    hasCurrentRoom: !!gameSocket.currentRoom,
    currentRoom: gameSocket.currentRoom,
    isConnected: gameSocket.isConnected
  })

  // 判断游戏是否真正开始（修复：基于guize9.md规则，检查桌面是否有牌）
  const isGameActuallyStarted = gameSocket.gameState && 
    gameSocket.gameState.players && 
    gameSocket.gameState.players.length >= 2 &&
    (gameSocket.gameState.gameStatus === 'playing' || 
     (gameSocket.gameState.targetsOnTable && gameSocket.gameState.targetsOnTable.length > 0) ||
     (gameSocket.gameState.toolsOnTable && gameSocket.gameState.toolsOnTable.length > 0) ||
     gameSocket.gameState.players.some(p => p.handCards && p.handCards.length > 0))

  // 游戏界面
  return (
    <div className="relative">
      {/* 调试 HUD 已移除（避免影响正式版本） */}
      <Toaster position="top-center" />
      
      {isGameActuallyStarted ? (
        // 游戏进行中
        <MobileDDZGameBoard
          gameState={gameSocket.gameState}
          currentUserId={mockUser.id.toString()}
          onSubmitAnswer={handleSubmitAnswer}
          onPassTurn={handlePassTurn}
          isDealingCards={false}
        />
      ) : gameSocket.currentRoom ? (
        // 房间等待界面
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-md mx-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-xl shadow-lg p-8"
              >
                {/* 房间信息 */}
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    🎮 游戏房间
                  </h2>
                  <p className="text-lg text-gray-600 bg-gray-100 rounded-lg px-4 py-2 font-mono">
                    {roomCode}
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    {gameSocket.gameState?.players?.length || gameSocket.currentRoom?.current_players || 1}/{gameSocket.currentRoom?.max_players || 4} 玩家
                  </p>
                </div>

                {/* 玩家列表 */}
                {gameSocket.gameState?.players && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-700 mb-3">👥 房间玩家</h3>
                    <div className="space-y-2">
                      {gameSocket.gameState.players.map((player: any, index: number) => (
                        <div key={`${player.userId}-${player.socketId || index}`} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                          <div className="flex items-center">
                            <span className="text-lg mr-2">
                              {player.userId.toString().includes('AI') ? '🤖' : '👤'}
                            </span>
                            <span className="font-medium text-gray-800">
                              {player.nickname}
                            </span>
                          </div>
                          <div className="text-sm text-gray-500">
                            {player.isReady ? '✅ 准备' : '⏳ 等待'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 操作按钮 */}
                <div className="space-y-4">
                  <button
                    onClick={async () => {
                      try {
                        const result = await gameSocket.addBotPlayer()
                        if (result.success) {
                          toast.success('已添加AI玩家')
                        } else {
                          toast.error(result.error || '添加AI失败')
                        }
                      } catch (error) {
                        toast.error('添加AI异常')
                      }
                    }}
                    disabled={gameSocket.isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-bold transition-colors"
                  >
                    {gameSocket.isLoading ? '⏳ 添加中...' : '🤖 添加AI玩家'}
                  </button>
                  
                  <button
                    onClick={async () => {
                      try {
                        const result = await gameSocket.startGame()
                        if (result.success) {
                          toast.success('游戏开始！')
                        } else {
                          toast.error(result.error || '开始游戏失败')
                        }
                      } catch (error) {
                        toast.error('开始游戏异常')
                      }
                    }}
                    disabled={gameSocket.isLoading}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white px-6 py-3 rounded-lg font-bold transition-colors"
                  >
                    {gameSocket.isLoading ? '⏳ 启动中...' : '🚀 开始游戏'}
                  </button>

                  <button
                    onClick={() => handleLeaveGame(true)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold transition-colors"
                  >
                    🚪 离开房间
                  </button>
                </div>

                {/* 提示信息 */}
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-600 text-center">
                    💡 添加AI玩家到4人，然后点击开始游戏
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      ) : (
        // 真正的加载状态
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
          <div className="flex items-center justify-center min-h-[600px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">正在加载游戏...</p>
            </div>
          </div>
        </div>
      )}

      {/* 浮动离开游戏按钮 - 仅游戏进行时显示 */}
      {gameSocket.gameState && (
        <button
          onClick={() => handleLeaveGame(false)}
          className="fixed top-4 right-4 z-50 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-bold"
        >
          离开游戏
        </button>
      )}
    </div>
  )
}
