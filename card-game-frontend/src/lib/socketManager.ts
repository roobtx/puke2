/**
 * 全局WebSocket连接管理器
 * 确保整个应用只有一个WebSocket连接实例
 */

import { io, Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@/types/multiplayer'

class SocketManager {
  private static instance: SocketManager | null = null
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null
  private isConnecting: boolean = false

  private constructor() {}

  static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager()
    }
    return SocketManager.instance
  }

  getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
    return this.socket
  }

  async connect(): Promise<Socket<ServerToClientEvents, ClientToServerEvents>> {
    console.log('[SocketManager] connect() called')
    
    // 如果已经连接，返回现有socket
    if (this.socket && this.socket.connected) {
      console.log('[SocketManager] Already connected, returning existing socket')
      return this.socket
    }

    // 如果正在连接中，等待连接完成
    if (this.isConnecting) {
      console.log('[SocketManager] Connection in progress, waiting...')
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          if (this.socket && this.socket.connected) {
            clearInterval(checkInterval)
            resolve(this.socket)
          }
        }, 100)
      })
    }

    // 创建新连接
    this.isConnecting = true
    const wsUrl = process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'http://localhost:3003'
    console.log('[SocketManager] Creating new connection to:', wsUrl)

    this.socket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      autoConnect: true
    })

    return new Promise((resolve) => {
      this.socket!.once('connect', () => {
        console.log('[SocketManager] Connected successfully')
        this.isConnecting = false
        resolve(this.socket!)
      })

      this.socket!.once('connect_error', () => {
        console.log('[SocketManager] Connection error')
        this.isConnecting = false
      })
    })
  }

  disconnect(): void {
    console.log('[SocketManager] Disconnecting...')
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false
  }
}

export default SocketManager.getInstance()