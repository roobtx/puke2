'use client'

import React, { createContext, useContext, useRef, useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import type { 
  ClientToServerEvents, 
  ServerToClientEvents,
  GameState,
  GameRoom,
  RoundAnswer,
  RoundResult 
} from '@/types/multiplayer'

interface GameSocketContextType {
  socket: Socket<ServerToClientEvents, ClientToServerEvents> | null
  isConnected: boolean
  gameState: GameState | null
  currentRoom: GameRoom | null
  isLoading: boolean
  error: string | null
  
  // 房间操作
  createRoom: (gameMode: 'beginner' | 'classic' | 'expert') => Promise<{ success: boolean; roomCode?: string; error?: string }>
  joinRoom: (roomCode: string) => Promise<{ success: boolean; error?: string }>
  leaveRoom: () => Promise<{ success: boolean; error?: string }>
  
  // 游戏操作
  setReady: () => Promise<{ success: boolean; error?: string }>
  startGame: () => Promise<{ success: boolean; error?: string }>
  addBotPlayer: () => Promise<{ success: boolean; error?: string }>
  submitAnswer: (answer: RoundAnswer) => Promise<{ success: boolean; result?: any; error?: string }>
  
  // 聊天
  sendMessage: (message: string) => void
  
  // 事件监听器
  onPlayerJoined: (callback: (data: any) => void) => () => void
  onPlayerLeft: (callback: (data: any) => void) => () => void
  onGameStateUpdate: (callback: (gameState: GameState) => void) => () => void
  onCardsDealt: (callback: (data: any) => void) => () => void
  onNewRound: (callback: (data: any) => void) => () => void
  onAnswerResult: (callback: (result: RoundResult) => void) => () => void
  onRoundTimeout: (callback: (data: any) => void) => () => void
  onGameFinished: (callback: (data: any) => void) => () => void
  onMessageReceived: (callback: (data: any) => void) => () => void
  onError: (callback: (data: any) => void) => () => void
}

const GameSocketContext = createContext<GameSocketContextType | null>(null)

interface GameSocketProviderProps {
  children: React.ReactNode
  userId: number
  nickname: string
}

export function GameSocketProvider({ children, userId, nickname }: GameSocketProviderProps) {
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const eventCallbacksRef = useRef<{ [key: string]: Function[] }>({})
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)
  const initializationRef = useRef(false)

  // 初始化WebSocket连接 - 全局单例
  useEffect(() => {
    if (!userId || !nickname || initializationRef.current) {
      return
    }

    console.log(`[SOCKET CONTEXT] 初始化全局WebSocket连接 - 用户: ${nickname} (${userId})`)
    initializationRef.current = true

    const wsUrl = process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'http://localhost:3003'
    
    const newSocket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      timeout: 5000,
      retries: 3
    })

    // 触发事件回调
    const triggerCallback = (event: string, data: any) => {
      if (eventCallbacksRef.current[event]) {
        eventCallbacksRef.current[event].forEach(callback => callback(data))
      }
    }

    // 连接事件
    newSocket.on('connect', () => {
      console.log(`[SOCKET CONTEXT] WebSocket已连接: ${newSocket.id}`)
      setIsConnected(true)
      setError(null)
    })

    newSocket.on('disconnect', (reason) => {
      console.log(`[SOCKET CONTEXT] WebSocket断开连接:`, reason)
      setIsConnected(false)
    })

    newSocket.on('connect_error', (error) => {
      console.error('[SOCKET CONTEXT] WebSocket连接错误:', error)
      setError('连接失败，请检查网络')
      setIsConnected(false)
    })

    // 游戏事件监听
    newSocket.on('room_created', (room) => {
      console.log('[SOCKET CONTEXT] 房间创建:', room)
      setCurrentRoom(room)
    })

    newSocket.on('room_joined', (data) => {
      console.log('[SOCKET CONTEXT] 加入房间:', data)
      setCurrentRoom(data.room)
      triggerCallback('player_joined', data)
    })

    newSocket.on('player_joined', (data) => {
      setCurrentRoom(data.room)
      triggerCallback('player_joined', data)
    })

    newSocket.on('player_left', (data) => {
      setCurrentRoom(data.room)
      triggerCallback('player_left', data)
    })

    newSocket.on('game_state_update', (gameState) => {
      console.log('[SOCKET CONTEXT] 游戏状态更新:', gameState)
      setGameState(gameState)
      triggerCallback('game_state_update', gameState)
    })

    newSocket.on('cards_dealt', (data) => {
      console.log('[SOCKET CONTEXT] 卡牌已发放:', data)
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

    return () => {
      console.log('[SOCKET CONTEXT] 清理WebSocket连接')
      if (newSocket) {
        newSocket.disconnect()
      }
      initializationRef.current = false
    }
  }, [userId, nickname])

  // 事件监听器管理
  const registerCallback = (event: string, callback: Function): (() => void) => {
    if (!eventCallbacksRef.current[event]) {
      eventCallbacksRef.current[event] = []
    }
    eventCallbacksRef.current[event].push(callback)

    // 返回清理函数
    return () => {
      if (eventCallbacksRef.current[event]) {
        eventCallbacksRef.current[event] = eventCallbacksRef.current[event].filter(cb => cb !== callback)
      }
    }
  }

  // API操作函数
  const createRoom = async (gameMode: 'beginner' | 'classic' | 'expert') => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    setIsLoading(true)
    try {
      return new Promise<{ success: boolean; roomCode?: string; error?: string }>((resolve) => {
        socket.emit('create_room', { userId, nickname, gameMode }, (response) => {
          setIsLoading(false)
          resolve(response)
        })
      })
    } catch (error) {
      setIsLoading(false)
      return { success: false, error: '创建房间失败' }
    }
  }

  const joinRoom = async (roomCode: string) => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    setIsLoading(true)
    try {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        socket.emit('join_room', { userId, nickname, roomCode }, (response) => {
          setIsLoading(false)
          resolve(response)
        })
      })
    } catch (error) {
      setIsLoading(false)
      return { success: false, error: '加入房间失败' }
    }
  }

  const leaveRoom = async () => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    try {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        socket.emit('leave_room', { userId }, (response) => {
          if (response.success) {
            setCurrentRoom(null)
            setGameState(null)
          }
          resolve(response)
        })
      })
    } catch (error) {
      return { success: false, error: '离开房间失败' }
    }
  }

  const setReady = async () => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    try {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        socket.emit('set_ready', { userId }, resolve)
      })
    } catch (error) {
      return { success: false, error: '设置准备状态失败' }
    }
  }

  const startGame = async () => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    setIsLoading(true)
    try {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        socket.emit('start_game', resolve)
        setIsLoading(false)
      })
    } catch (error) {
      setIsLoading(false)
      return { success: false, error: '开始游戏失败' }
    }
  }

  const addBotPlayer = async () => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    try {
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        socket.emit('add_bot_player', resolve)
      })
    } catch (error) {
      return { success: false, error: '添加虚拟对手失败' }
    }
  }

  const submitAnswer = async (answer: RoundAnswer) => {
    if (!socket || !isConnected) {
      return { success: false, error: '连接未建立' }
    }

    try {
      return new Promise<{ success: boolean; result?: any; error?: string }>((resolve) => {
        socket.emit('submit_answer', answer, resolve)
      })
    } catch (error) {
      return { success: false, error: '提交答案失败' }
    }
  }

  const sendMessage = (message: string) => {
    if (socket && isConnected) {
      socket.emit('send_message', { userId, message })
    }
  }

  const contextValue: GameSocketContextType = {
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
    sendMessage,
    
    onPlayerJoined: (callback) => registerCallback('player_joined', callback),
    onPlayerLeft: (callback) => registerCallback('player_left', callback),
    onGameStateUpdate: (callback) => registerCallback('game_state_update', callback),
    onCardsDealt: (callback) => registerCallback('cards_dealt', callback),
    onNewRound: (callback) => registerCallback('new_round', callback),
    onAnswerResult: (callback) => registerCallback('answer_result', callback),
    onRoundTimeout: (callback) => registerCallback('round_timeout', callback),
    onGameFinished: (callback) => registerCallback('game_finished', callback),
    onMessageReceived: (callback) => registerCallback('message_received', callback),
    onError: (callback) => registerCallback('error', callback)
  }

  return (
    <GameSocketContext.Provider value={contextValue}>
      {children}
    </GameSocketContext.Provider>
  )
}

export function useGameSocketContext(): GameSocketContextType {
  const context = useContext(GameSocketContext)
  if (!context) {
    throw new Error('useGameSocketContext must be used within a GameSocketProvider')
  }
  return context
}