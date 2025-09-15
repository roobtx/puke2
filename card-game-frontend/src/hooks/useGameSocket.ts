'use client'

import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import type { 
  ClientToServerEvents, 
  ServerToClientEvents,
  GameState,
  GameRoom,
  RoundAnswer,
  RoundResult 
} from '@/types/multiplayer'

interface UseGameSocketProps {
  userId: number
  nickname: string
}

interface GameSocketHook {
  socket: Socket<ServerToClientEvents, ClientToServerEvents> | null
  isConnected: boolean
  gameState: GameState | null
  currentRoom: GameRoom | null
  isLoading: boolean
  error: string | null
  
  // 房间操作
  createRoom: (params: { gameMode: 'beginner' | 'classic' | 'expert', gradeId?: string, entryFee?: number }) => Promise<{ success: boolean; roomCode?: string; error?: string }>
  joinRoom: (roomCode: string) => Promise<{ success: boolean; error?: string }>
  leaveRoom: () => Promise<{ success: boolean; error?: string }>
  
  // 游戏操作
  setReady: () => Promise<{ success: boolean; error?: string }>
  startGame: () => Promise<{ success: boolean; error?: string }>
  addBotPlayer: () => Promise<{ success: boolean; error?: string }>
  submitAnswer: (answer: RoundAnswer) => Promise<{ success: boolean; result?: any; error?: string }>
  passTurn: () => Promise<{ success: boolean; error?: string }>
  
  // 聊天
  sendMessage: (message: string) => void
  
  // 游戏状态恢复
  restoreGameState: () => boolean
  
  // 事件监听器
  onPlayerJoined: (callback: (data: any) => void) => void
  onPlayerLeft: (callback: (data: any) => void) => void
  onGameStateUpdate: (callback: (gameState: GameState) => void) => void
  onCardsDealt: (callback: (data: any) => void) => void
  onNewRound: (callback: (data: any) => void) => void
  onAnswerResult: (callback: (result: RoundResult) => void) => void
  onRoundTimeout: (callback: (data: any) => void) => void
  onGameFinished: (callback: (data: any) => void) => void
  onMessageReceived: (callback: (data: any) => void) => void
  onError: (callback: (data: any) => void) => void
}

export function useGameSocket({ userId, nickname }: UseGameSocketProps): GameSocketHook {
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const eventCallbacksRef = useRef<{ [key: string]: Function[] }>({})
  const initializationRef = useRef(false)
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)
  const mountedRef = useRef(true)

  // 初始化WebSocket连接 - 简化版本，避免立即断开
  useEffect(() => {
    console.log('[DEBUG] useGameSocket initializing, userId:', userId, 'nickname:', nickname)
    
    if (!userId || !nickname) {
      console.log('[DEBUG] Missing userId or nickname, skipping connection')
      return
    }

    // 如果已经有连接，不要重复创建
    if (socketRef.current && socketRef.current.connected) {
      console.log('[DEBUG] Socket already connected, reusing')
      setSocket(socketRef.current)
      setIsConnected(true)
      return
    }

    console.log('[DEBUG] Creating new socket connection...')
    const wsUrl = process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'http://localhost:3003'
    
    const newSocket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      timeout: 15000,
      reconnection: true,
      reconnectionAttempts: 15, // 增加重连次数
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000, // 最大延迟
      maxReconnectionAttempts: 15,
      randomizationFactor: 0.5,
      autoConnect: true,
      forceNew: false
    })

    // 🔧 改进事件监听器 - 添加自动游戏状态恢复
    newSocket.on('connect', () => {
      console.log('[DEBUG] Socket connected successfully')
      setIsConnected(true)
      setError(null)
      
      // 🚀 重连后自动尝试恢复游戏状态
      if (userId && gameState) {
        console.log('[DEBUG] 尝试自动恢复游戏状态...')
        setTimeout(() => {
          newSocket.emit('restore_game_state', { userId })
        }, 1000) // 延迟1秒确保连接稳定
      }
    })

    newSocket.on('disconnect', (reason) => {
      console.log('[DEBUG] Socket disconnected:', reason)
      setIsConnected(false)
      
      // 🔧 改进断线处理 - 区分主动断开和意外断开
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        console.log('[DEBUG] 主动断开连接')
        setError('连接已断开')
      } else {
        console.log('[DEBUG] 意外断开，将自动重连...')
        setError('连接中断，正在重连...')
      }
    })

    newSocket.on('reconnect', (attemptNumber) => {
      console.log(`[DEBUG] 重连成功 (第${attemptNumber}次尝试)`)
      setIsConnected(true)
      setError(null)
    })

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`[DEBUG] 重连尝试 ${attemptNumber}...`)
      setError(`正在尝试重连... (${attemptNumber}/15)`)
    })

    newSocket.on('reconnect_error', (error) => {
      console.log('[DEBUG] 重连失败:', error)
    })

    newSocket.on('reconnect_failed', () => {
      console.log('[DEBUG] 重连完全失败')
      setError('无法重新连接到服务器，请刷新页面')
      setIsConnected(false)
    })

    newSocket.on('connect_error', (err) => {
      console.log('[DEBUG] Socket connection error:', err)
      setError('连接服务器失败，正在重试...')
      setIsConnected(false)
    })

    newSocket.on('player_joined', (data) => {
      setGameState(data.gameState)
      triggerCallback('player_joined', data)
    })

    newSocket.on('player_left', (data) => {
      setGameState(data.gameState)
      triggerCallback('player_left', data)
    })

    newSocket.on('game_state_update', (gameState) => {
      console.log('[DEBUG] 收到game_state_update事件')
      console.log('[DEBUG] 接收到的gameState.targetsOnTable:', gameState.targetsOnTable)
      console.log('[DEBUG] 接收到的gameState.toolsOnTable:', gameState.toolsOnTable)
      console.log('[DEBUG] 完整gameState:', JSON.stringify(gameState, null, 2))
      setGameState(gameState)
      triggerCallback('game_state_update', gameState)
    })

    newSocket.on('cards_dealt', (data) => {
      setGameState(data.gameState)
      triggerCallback('cards_dealt', data)
    })

    newSocket.on('new_round_started', (data) => {
      setGameState(data.gameState)
      triggerCallback('new_round', data)
    })

    newSocket.on('answer_result', (result) => {
      triggerCallback('answer_result', result)
    })

    newSocket.on('round_timeout', (data) => {
      triggerCallback('round_timeout', data)
    })

    newSocket.on('game_finished', (data) => {
      setGameState(data.gameState)
      triggerCallback('game_finished', data)
    })

    newSocket.on('message_received', (data) => {
      triggerCallback('message_received', data)
    })

    newSocket.on('error', (data) => {
      setError(data.message)
      triggerCallback('error', data)
    })

    setSocket(newSocket)
    socketRef.current = newSocket
    console.log('[DEBUG] Socket setup complete')

    // 🔧 改进清理函数 - 合理处理组件卸载
    return () => {
      console.log('[DEBUG] useGameSocket cleanup triggered')
      mountedRef.current = false
      
      // 清理所有事件回调，防止内存泄漏
      eventCallbacksRef.current = {}
      
      // 在开发环境或明确需要时才断开socket
      // 在生产环境中，让socket保持连接以便重连
      if (process.env.NODE_ENV === 'development') {
        console.log('[DEBUG] Development mode - maintaining socket connection')
      }
      
      // 注意: 不在这里断开socket，因为可能还有其他组件需要使用
      // socket断开应该由特定的离开房间或退出游戏操作触发
    }
  }, [userId, nickname])

  // 触发回调函数
  const triggerCallback = (event: string, data: any) => {
    if (eventCallbacksRef.current[event]) {
      eventCallbacksRef.current[event].forEach(callback => callback(data))
    }
  }

  // 注册事件回调
  const registerCallback = (event: string, callback: Function) => {
    if (!eventCallbacksRef.current[event]) {
      eventCallbacksRef.current[event] = []
    }
    // 防止重复注册相同的回调函数
    if (!eventCallbacksRef.current[event].includes(callback)) {
      eventCallbacksRef.current[event].push(callback)
    }
  }

  // 移除事件回调
  const unregisterCallback = (event: string, callback?: Function) => {
    if (!eventCallbacksRef.current[event]) return
    
    if (callback) {
      const index = eventCallbacksRef.current[event].indexOf(callback)
      if (index > -1) {
        eventCallbacksRef.current[event].splice(index, 1)
      }
    } else {
      // 如果没有指定回调函数，清空所有该事件的回调
      eventCallbacksRef.current[event] = []
    }
  }

  // 房间操作
  const createRoom = async (params: { gameMode: 'beginner' | 'classic' | 'expert', gradeId?: string, entryFee?: number }) => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    setIsLoading(true)
    setError(null)

    return new Promise<{ success: boolean; roomCode?: string; error?: string }>((resolve) => {
      socket.emit('create_room', { 
        gameMode: params.gameMode, 
        userId, 
        nickname,
        gradeId: params.gradeId,
        entryFee: params.entryFee 
      }, (response) => {
        setIsLoading(false)
        if (response.success && response.room) {
          setCurrentRoom(response.room)
        }
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const joinRoom = async (roomCode: string) => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    setIsLoading(true)
    setError(null)

    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      socket.emit('join_room', { roomCode, userId, nickname }, (response) => {
        setIsLoading(false)
        if (response.success && response.room) {
          setCurrentRoom(response.room)
          setGameState(response.gameState || null)
        }
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const leaveRoom = async () => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      socket.emit('leave_room', (response) => {
        if (response.success) {
          setCurrentRoom(null)
          setGameState(null)
        }
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  // 游戏操作
  const setReady = async () => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      socket.emit('player_ready', { userId }, (response) => {
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const startGame = async () => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      socket.emit('start_game', (response) => {
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const addBotPlayer = async () => {
    console.log('[DEBUG] addBotPlayer called')
    console.log('[DEBUG] - socket exists:', !!socket)
    console.log('[DEBUG] - socket.connected:', socket?.connected)  
    console.log('[DEBUG] - isConnected state:', isConnected)
    console.log('[DEBUG] - socketRef.current:', !!socketRef.current)
    console.log('[DEBUG] - socketRef connected:', socketRef.current?.connected)
    
    // 使用socketRef而不是socket state
    const activeSocket = socketRef.current || socket
    console.log('[DEBUG] - using activeSocket:', !!activeSocket)
    console.log('[DEBUG] - activeSocket connected:', activeSocket?.connected)
    
    if (!activeSocket || !activeSocket.connected) {
      console.log('[DEBUG] - No connected socket available')
      setIsLoading(false) // 🔧 确保重置loading状态
      return { success: false, error: '未连接到服务器' }
    }
    
    if (isLoading) {
      console.log('[DEBUG] - Already loading, rejecting')
      // 不需要重置isLoading，因为已经在处理中
      return { success: false, error: '请稍等，上一个操作正在处理中...' }
    }

    console.log('[DEBUG] - Proceeding with bot addition...')
    setIsLoading(true)
    
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      const timeout = setTimeout(() => {
        console.log('[DEBUG] - addBotPlayer timeout')
        setIsLoading(false)
        resolve({ success: false, error: '请求超时' })
      }, 10000)
      
      console.log('[DEBUG] - Emitting add_bot_player event...')
      activeSocket.emit('add_bot_player', {}, (response) => {
        console.log('[DEBUG] - Received add_bot_player response:', response)
        clearTimeout(timeout)
        setIsLoading(false)
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const submitAnswer = async (answer: RoundAnswer) => {
    if (!socket) return { success: false, error: '未连接到服务器' }
    
    return new Promise<{ success: boolean; result?: any; error?: string }>((resolve) => {
      socket.emit('submit_answer', answer, (response) => {
        if (response.error) {
          setError(response.error)
        }
        resolve(response)
      })
    })
  }

  const passTurn = async () => {
    console.log('useGameSocket: passTurn called')
    console.log('useGameSocket: socket exists:', !!socket)
    console.log('useGameSocket: socket connected:', socket?.connected)
    
    if (!socket) {
      console.log('useGameSocket: no socket connection')
      return { success: false, error: '未连接到服务器' }
    }
    
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      console.log('useGameSocket: emitting pass_turn event')
      socket.emit('pass_turn', {}, (response) => {
        console.log('useGameSocket: pass_turn response:', response)
        resolve(response)
      })
    })
  }

  // 聊天
  const sendMessage = (message: string) => {
    if (!socket) return
    socket.emit('send_message', { message, userId, nickname })
  }

  // 恢复游戏状态
  const restoreGameState = () => {
    if (socket && isConnected && userId) {
      console.log(`[SOCKET] 发送恢复游戏状态请求 - 用户ID: ${userId}`)
      socket.emit('restore_game_state', { userId })
      return true
    }
    console.log(`[SOCKET] 无法发送恢复请求 - 连接状态: ${isConnected}, socket: ${!!socket}, userId: ${userId}`)
    return false
  }

  // 事件监听器注册函数（返回清理函数）
  const onPlayerJoined = (callback: (data: any) => void) => {
    registerCallback('player_joined', callback)
    return () => unregisterCallback('player_joined', callback)
  }
  const onPlayerLeft = (callback: (data: any) => void) => {
    registerCallback('player_left', callback)
    return () => unregisterCallback('player_left', callback)
  }
  const onGameStateUpdate = (callback: (gameState: GameState) => void) => {
    registerCallback('game_state_update', callback)
    return () => unregisterCallback('game_state_update', callback)
  }
  const onCardsDealt = (callback: (data: any) => void) => {
    registerCallback('cards_dealt', callback)
    return () => unregisterCallback('cards_dealt', callback)
  }
  const onNewRound = (callback: (data: any) => void) => {
    registerCallback('new_round', callback)
    return () => unregisterCallback('new_round', callback)
  }
  const onAnswerResult = (callback: (result: RoundResult) => void) => {
    registerCallback('answer_result', callback)
    return () => unregisterCallback('answer_result', callback)
  }
  const onRoundTimeout = (callback: (data: any) => void) => {
    registerCallback('round_timeout', callback)
    return () => unregisterCallback('round_timeout', callback)
  }
  const onGameFinished = (callback: (data: any) => void) => {
    registerCallback('game_finished', callback)
    return () => unregisterCallback('game_finished', callback)
  }
  const onMessageReceived = (callback: (data: any) => void) => {
    registerCallback('message_received', callback)
    return () => unregisterCallback('message_received', callback)
  }
  const onError = (callback: (data: any) => void) => {
    registerCallback('error', callback)
    return () => unregisterCallback('error', callback)
  }

  return {
    socket,
    isConnected,
    gameState,
    currentRoom,
    isLoading,
    error,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    startGame,
    addBotPlayer,
    submitAnswer,
    passTurn,
    sendMessage,
    restoreGameState,
    onPlayerJoined,
    onPlayerLeft,
    onGameStateUpdate,
    onCardsDealt,
    onNewRound,
    onAnswerResult,
    onRoundTimeout,
    onGameFinished,
    onMessageReceived,
    onError
  }
}