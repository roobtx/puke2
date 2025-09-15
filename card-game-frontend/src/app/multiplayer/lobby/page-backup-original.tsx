'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast, Toaster } from 'react-hot-toast'
import { useGameSocket } from '@/hooks/useGameSocket'
import { GameMode } from '@/types/multiplayer'

export default function GameLobbyPage() {
  const router = useRouter()
  
  // 模拟用户数据 - 使用useMemo确保稳定引用
  const mockUser = useMemo(() => {
    const user = {
      id: Math.floor(Math.random() * 10000),
      nickname: `玩家${Math.floor(Math.random() * 1000)}`
    }
    // 存储用户信息到sessionStorage供游戏页面使用
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('gameUser', JSON.stringify(user))
    }
    console.log('[LOBBY] Created user:', user)
    return user
  }, [])
  
  const [currentView, setCurrentView] = useState<'menu' | 'create' | 'join' | 'lobby'>('menu')
  const [selectedMode, setSelectedMode] = useState<GameMode>('beginner')
  const [roomCodeInput, setRoomCodeInput] = useState('')
  
  // 防重复操作标志
  const isStartingGame = useRef(false)
  const isAddingBot = useRef(false)

  const gameSocket = useGameSocket({
    userId: mockUser.id,
    nickname: mockUser.nickname
  })

  // 稳定的事件处理函数
  const handlePlayerJoined = useCallback((data: any) => {
    toast.success(`${data.player.nickname} 加入了游戏`)
  }, [])

  const handlePlayerLeft = useCallback((data: any) => {
    toast(`${data.message}`, { icon: '👋' })
  }, [])

  const handleError = useCallback((data: any) => {
    toast.error(data.message)
  }, [])

  // 关键修复：监听游戏状态更新
  const handleGameStateUpdate = useCallback((gameState: any) => {
    console.log('收到游戏状态更新:', gameState.players?.length, '个玩家')
    // 状态已经在useGameSocket中更新，这里只是触发重新渲染
  }, [])

  // 游戏开始时跳转到游戏页面
  const handleCardsDealt = useCallback((data: any) => {
    toast.success(data.message)
    if (gameSocket.currentRoom?.room_code) {
      // 立即跳转以保持WebSocket连接
      console.log(`[LOBBY] 收到卡牌发放，立即跳转到游戏页面: ${gameSocket.currentRoom.room_code}`)
      router.push(`/multiplayer/game/${gameSocket.currentRoom?.room_code}`)
    }
  }, [router, gameSocket.currentRoom?.room_code])

  const handleGameFinished = useCallback((data: any) => {
    toast.success(`游戏结束！获胜者：${data.winner}`)
  }, [])

  useEffect(() => {
    // 注册事件监听器
    const unsubscribePlayerJoined = gameSocket.onPlayerJoined(handlePlayerJoined)
    const unsubscribePlayerLeft = gameSocket.onPlayerLeft(handlePlayerLeft)
    const unsubscribeError = gameSocket.onError(handleError)
    const unsubscribeCardsDealt = gameSocket.onCardsDealt(handleCardsDealt)
    const unsubscribeGameFinished = gameSocket.onGameFinished(handleGameFinished)
    const unsubscribeGameStateUpdate = gameSocket.onGameStateUpdate(handleGameStateUpdate)

    return () => {
      unsubscribePlayerJoined()
      unsubscribePlayerLeft()
      unsubscribeError()
      unsubscribeCardsDealt()
      unsubscribeGameFinished()
      unsubscribeGameStateUpdate()
    }
  }, [handlePlayerJoined, handlePlayerLeft, handleError, handleCardsDealt, handleGameFinished, handleGameStateUpdate])

  const handleCreateRoom = async () => {
    console.log('[LOBBY] Creating room with user:', mockUser)
    const result = await gameSocket.createRoom(selectedMode)
    if (result.success && result.roomCode) {
      toast.success(`房间创建成功！房间号：${result.roomCode}`)
      console.log('[LOBBY] Room created successfully, switching to lobby view')
      setCurrentView('lobby')
    } else {
      toast.error(result.error || '创建房间失败')
    }
  }

  const handleJoinRoom = async () => {
    if (!roomCodeInput.trim()) {
      toast.error('请输入房间号')
      return
    }

    const result = await gameSocket.joinRoom(roomCodeInput.toUpperCase())
    if (result.success) {
      toast.success('成功加入房间')
      setCurrentView('lobby')
    } else {
      toast.error(result.error || '加入房间失败')
    }
  }

  const handleReady = async () => {
    const result = await gameSocket.setReady()
    if (result.success) {
      toast.success('已准备')
    } else {
      toast.error(result.error || '准备失败')
    }
  }

  const handleLeaveRoom = async () => {
    const result = await gameSocket.leaveRoom()
    if (result.success) {
      setCurrentView('menu')
      toast.success('已离开房间')
    }
  }

  const handleAddBot = useCallback(async () => {
    // 统一的防重复机制 - 只使用一种保护
    if (isAddingBot.current) {
      console.log('[LOBBY] 正在添加虚拟对手，忽略重复点击')
      return
    }
    
    // 检查当前虚拟对手数量
    const currentBots = gameSocket.gameState?.players.filter(p => p.nickname.startsWith('🤖')).length || 0
    if (currentBots >= 3) {
      toast.error('最多只能添加3个虚拟对手')
      return
    }
    
    console.log(`[LOBBY] 开始添加虚拟对手 - 用户ID: ${mockUser.id}`)
    isAddingBot.current = true
    
    try {
      const result = await gameSocket.addBotPlayer()
      if (result.success) {
        toast.success('🤖 虚拟对手已加入游戏')
      } else {
        toast.error(result.error || '添加虚拟对手失败')
      }
    } finally {
      // 确保标志被重置
      isAddingBot.current = false
    }
  }, [gameSocket.gameState?.players, mockUser.id])

  const handleStartGame = useCallback(async () => {
    if (isStartingGame.current) {
      console.log('正在开始游戏，忽略重复调用')
      return
    }

    if (gameSocket.isLoading) {
      toast.error('操作进行中，请稍候')
      return
    }

    console.log(`[LOBBY] 开始游戏 - 用户ID: ${mockUser.id}`)
    isStartingGame.current = true

    try {
      const result = await gameSocket.startGame()
      if (result.success) {
        toast.success('🎯 游戏即将开始！')
      } else {
        toast.error(result.error || '开始游戏失败')
      }
    } finally {
      isStartingGame.current = false
    }
  }, [gameSocket, mockUser.id])

  const getGameModeInfo = (mode: GameMode) => {
    const modeInfo = {
      beginner: { name: '入门模式', desc: '仅使用乘法，适合新手', icon: '🎯', color: 'text-green-600' },
      classic: { name: '经典模式', desc: '使用四则运算，考验计算', icon: '🧠', color: 'text-blue-600' },
      expert: { name: '高手模式', desc: '限时抢答，极速挑战', icon: '⚡', color: 'text-purple-600' }
    }
    return modeInfo[mode]
  }

  // 房间大厅界面
  if (currentView === 'lobby' && gameSocket.currentRoom) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        <Toaster position="top-center" />
        
        <div className="container mx-auto px-4 py-8">
          {/* 房间信息 */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-3xl font-bold text-indigo-600 mb-4">
              🏠 游戏房间: {gameSocket.currentRoom.room_code}
            </h1>
            {/* DEBUG: WebSocket状态显示 */}
            <div className="text-sm text-gray-600 mb-4 p-2 bg-yellow-50 rounded">
              <p>🔌 连接状态: {gameSocket.isConnected ? '✅ 已连接' : '❌ 未连接'}</p>
              <p>🔗 Socket对象: {gameSocket.socket ? '✅ 存在' : '❌ 不存在'}</p>
              {gameSocket.error && <p className="text-red-600">⚠️ 错误: {gameSocket.error}</p>}
            </div>
            <div className="flex items-center justify-center gap-4 mb-4">
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                getGameModeInfo(gameSocket.currentRoom.game_mode).color
              } bg-white shadow`}>
                {getGameModeInfo(gameSocket.currentRoom.game_mode).icon} {getGameModeInfo(gameSocket.currentRoom.game_mode).name}
              </span>
              <span className="px-3 py-1 rounded-full text-sm font-semibold text-gray-600 bg-white shadow">
                {gameSocket.gameState?.players.length || gameSocket.currentRoom.current_players}/{gameSocket.currentRoom.max_players} 人
              </span>
            </div>
            <div className="space-x-4">
              <button onClick={handleLeaveRoom} className="btn-secondary">
                离开房间
              </button>
              <Link href="/" className="btn-outline">
                返回首页
              </Link>
            </div>
          </motion.div>

          <div className="max-w-2xl mx-auto">
            {/* 玩家列表 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl shadow-lg p-6 mb-6"
            >
              <h2 className="text-xl font-bold mb-4 text-center">👥 玩家列表</h2>
              <div className="space-y-3 mb-6">
                {gameSocket.gameState?.players.map((player) => (
                  <div
                    key={player.userId}
                    className={`p-3 rounded-lg border-2 transition-colors ${
                      player.isReady
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full mr-2 ${
                          player.isReady ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                        <span className="font-semibold">{player.nickname}</span>
                        {player.userId === gameSocket.currentRoom?.creator_id && (
                          <span className="ml-2 text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded">
                            房主
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600">
                        {player.isReady ? '✅ 已准备' : '⏳ 等待中'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* 操作按钮 */}
              <div className="space-y-3">
                {!gameSocket.gameState?.players.find(p => p.userId === mockUser.id)?.isReady ? (
                  <button
                    onClick={handleReady}
                    disabled={gameSocket.isLoading}
                    className="btn-primary w-full disabled:opacity-50"
                  >
                    {gameSocket.isLoading ? '准备中...' : '🚀 准备游戏'}
                  </button>
                ) : (
                  <div className="text-green-600 font-semibold text-center py-2">
                    ✅ 已准备，等待其他玩家
                  </div>
                )}
                
                {/* 添加虚拟对手按钮 */}
                <button
                  onClick={handleAddBot}
                  disabled={gameSocket.isLoading}
                  className="btn-secondary w-full disabled:opacity-50"
                >
                  {gameSocket.isLoading ? '🔄 添加中...' : '🤖 添加虚拟对手'}
                </button>
                
                {/* 开始游戏按钮 */}
                <button
                  onClick={handleStartGame}
                  disabled={gameSocket.isLoading || gameSocket.gameState?.players.length === 0}
                  className="btn-success w-full disabled:opacity-50"
                >
                  {gameSocket.isLoading ? '启动中...' : '🎯 开始游戏'}
                </button>
              </div>
            </motion.div>

            {/* 游戏说明 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <div className="text-center">
                <div className="text-4xl mb-4">🎮</div>
                <h3 className="text-xl font-bold text-gray-700 mb-4">等待游戏开始</h3>
                <p className="text-gray-600 mb-4">
                  现在支持单人开始游戏，系统会自动添加虚拟对手
                </p>
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2">游戏规则:</h4>
                  <p className="text-sm text-gray-600">
                    {getGameModeInfo(gameSocket.currentRoom.game_mode).desc}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 连接状态 */}
          <div className="fixed bottom-4 right-4">
            <div className={`px-3 py-2 rounded-full text-sm font-semibold shadow-lg ${
              gameSocket.isConnected
                ? 'bg-green-500 text-white'
                : 'bg-red-500 text-white'
            }`}>
              {gameSocket.isConnected ? '🟢 已连接' : '🔴 连接中...'}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 主菜单界面
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-indigo-600 mb-4">🎮 游戏大厅</h1>
          <p className="text-xl text-gray-600 mb-8">
            创建或加入房间，与朋友一起挑战卡玛牌计算游戏
          </p>
          <Link href="/" className="btn-secondary">
            返回首页
          </Link>
        </motion.div>

        {/* 主菜单 */}
        {currentView === 'menu' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-md mx-auto"
          >
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="space-y-4">
                <button
                  onClick={() => setCurrentView('create')}
                  className="w-full btn-primary text-lg py-4"
                >
                  🏠 创建房间
                </button>
                
                <button
                  onClick={() => setCurrentView('join')}
                  className="w-full btn-secondary text-lg py-4"
                >
                  🚪 加入房间
                </button>

                <div className="pt-4 text-center">
                  <div className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-semibold ${
                    gameSocket.isConnected
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {gameSocket.isConnected ? '🟢 服务器已连接' : '🔴 连接服务器中...'}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 创建房间 */}
        {currentView === 'create' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto"
          >
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-center mb-6">🏠 创建游戏房间</h2>
              
              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-3">选择游戏模式:</label>
                <div className="space-y-3">
                  {(['beginner', 'classic', 'expert'] as GameMode[]).map((mode) => {
                    const info = getGameModeInfo(mode)
                    return (
                      <button
                        key={mode}
                        onClick={() => setSelectedMode(mode)}
                        className={`w-full p-4 rounded-lg border-2 text-left transition-colors ${
                          selectedMode === mode
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center">
                          <span className="text-2xl mr-3">{info.icon}</span>
                          <div>
                            <div className={`font-semibold ${info.color}`}>{info.name}</div>
                            <div className="text-sm text-gray-600">{info.desc}</div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentView('menu')}
                  className="flex-1 btn-secondary"
                >
                  返回
                </button>
                <button
                  onClick={handleCreateRoom}
                  disabled={gameSocket.isLoading || !gameSocket.isConnected}
                  className="flex-1 btn-primary disabled:opacity-50"
                >
                  {gameSocket.isLoading ? '创建中...' : '🚀 创建房间'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 加入房间 */}
        {currentView === 'join' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md mx-auto"
          >
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-center mb-6">🚪 加入游戏房间</h2>
              
              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-3">输入房间号:</label>
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="请输入6位房间号"
                  maxLength={6}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500 text-center text-xl font-mono tracking-wider"
                />
                <p className="text-sm text-gray-500 mt-2 text-center">
                  房间号由房主提供，通常为6位大写字母和数字
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentView('menu')}
                  className="flex-1 btn-secondary"
                >
                  返回
                </button>
                <button
                  onClick={handleJoinRoom}
                  disabled={gameSocket.isLoading || !gameSocket.isConnected || !roomCodeInput.trim()}
                  className="flex-1 btn-primary disabled:opacity-50"
                >
                  {gameSocket.isLoading ? '加入中...' : '🚪 加入房间'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 错误提示 */}
        {gameSocket.error && (
          <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2">
            <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg">
              ❌ {gameSocket.error}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}