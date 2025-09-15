import { Server } from 'socket.io'
import { createServer } from 'http'
import { executeQuery } from './database'
import type { 
  GameRoom, 
  RoomPlayer, 
  GameState, 
  ToolCard, 
  TargetCard,
  WebSocketMessage,
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
} from '@/types/multiplayer'

// WebSocket服务器配置
export class GameWebSocketServer {
  private io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>
  private gameStates: Map<string, GameState> = new Map()
  private playerRooms: Map<string, string> = new Map() // socket.id -> room_code
  private userToSocket: Map<number, string> = new Map() // user_id -> socket.id（最新连接）
  private roomAddingBotStatus: Map<string, boolean> = new Map() // room_code -> isAdding
  private roomStartingGameStatus: Map<string, boolean> = new Map() // room_code -> isStarting
  private roundTimers: Map<string, NodeJS.Timeout> = new Map() // room_code -> timer
  private roomAdvancingRound: Map<string, boolean> = new Map() // 防抖：房间是否正在进入新一轮

  constructor(httpServer: any) {
    const originList = new Set([
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://localhost:3004',
    ])
    if (process.env.FRONTEND_URL) {
      originList.add(process.env.FRONTEND_URL)
      // 兼容 https 场景（若 FRONTEND_URL 未指定协议或为 http，则补全 https 版本）
      try {
        const u = new URL(process.env.FRONTEND_URL)
        if (u.protocol === 'http:') {
          originList.add('https://' + u.host)
        }
      } catch {}
    }
    // 常用生产域名（可安全重复存在于Set中）
    originList.add('https://coma.pw15.com')

    this.io = new Server(httpServer, {
      cors: {
        origin: Array.from(originList),
        methods: ["GET", "POST"]
      }
    })

    this.setupEventHandlers()
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`客户端连接: ${socket.id}`)
      
      // 监听断开事件
      socket.on('disconnect', () => {
        console.log(`客户端断开: ${socket.id}`)
        this.cleanupPlayerConnection(socket.id)
      })

      // 🪙 guize.md规则8：获取用户卡玛币余额
      socket.on('get_kama_balance', async (data, callback) => {
        try {
          const balance = await this.getKamaBalance(data.userId)
          callback({ success: true, balance })
        } catch (error) {
          console.error('获取卡玛币余额失败:', error)
          callback({ success: false, error: '获取余额失败' })
        }
      })

      // 自动恢复游戏状态
      socket.on('restore_game_state', async (data) => {
        try {
          const { userId } = data
          console.log(`🔄 尝试为用户 ${userId} 恢复游戏状态`)
          
          // 查找用户参与的进行中的游戏
          for (const [roomCode, gameState] of this.gameStates.entries()) {
            const player = gameState.players.find(p => p.userId === userId)
            if (player && gameState.gameStatus === 'playing') {
              console.log(`✅ 找到进行中的游戏，房间: ${roomCode}`)
              
              // 🔧 重要修复：恢复玩家连接状态
              player.socketId = socket.id
              player.connectionStatus = 'connected'  // 恢复连接状态
              
              this.userToSocket.set(userId, socket.id)
              this.playerRooms.set(socket.id, roomCode)
              
              // 让socket加入房间
              socket.join(roomCode)
              
              // 发送当前游戏状态
              socket.emit('game_state_update', gameState)
              
              // 通知房间其他玩家重连成功
              socket.to(roomCode).emit('player_reconnected', {
                player: { userId, nickname: player.nickname },
                gameState,
                message: `${player.nickname} 重新连接成功！`
              })
              
              console.log(`🎉 用户 ${player.nickname} 重连成功，游戏继续`)
              return
            }
          }
          
          console.log(`⚠️ 用户 ${userId} 没有进行中的游戏`)
        } catch (error) {
          console.error('恢复游戏状态失败:', error)
        }
      })

      // 创建房间
      socket.on('create_room', async (data, callback) => {
        try {
          const roomCode = this.generateRoomCode()
          const gameMode = data.gameMode || 'beginner'
          const userId = typeof data.userId === 'number' ? data.userId : parseInt(data.userId) || Math.floor(Math.random() * 1000000)
          const gradeId = data.gradeId || 'lobby'
          const entryFee = data.entryFee || 0
          
          console.log(`创建房间: ${roomCode}, 游戏模式: ${gameMode}, 等级: ${gradeId}, 入场费: ${entryFee}`)
          
          const room: GameRoom = await this.createGameRoom(roomCode, gameMode, userId, gradeId, entryFee)
          
          socket.join(roomCode)
          this.playerRooms.set(socket.id, roomCode)
          // 更新用户到socket的映射
          this.userToSocket.set(userId, socket.id)
          
          // 初始化游戏状态
          this.gameStates.set(roomCode, {
            roomCode,
            gameMode: gameMode,
            players: [{ 
              userId: userId, 
              socketId: socket.id, 
              nickname: data.nickname,
              isReady: false,
              score: 0,
              wonCards: [],
              handCards: [],
              connectionStatus: 'connected'
            }],
            currentRound: 0,
            maxRounds: gameMode === 'expert' ? 10 : 15,
            targetCard: null,
            gameStatus: 'waiting',
            roundStartTime: null,
            timeLimit: gameMode === 'expert' ? 30 : 60,
            targetsOnTable: [],  // 🔧 初始化目标牌数组
            toolsOnTable: [],     // 🔧 初始化工具牌数组
            gradeId: gradeId,     // 添加等级信息
            entryFee: entryFee    // 添加入场费信息
          })

          if (callback) {
            callback({ success: true, room, roomCode })
          }
          // 向客户端发送房间创建成功事件
          socket.emit('room_created', { roomCode, room })
        } catch (error) {
          console.error('创建房间失败:', error)
          if (callback) {
            callback({ success: false, error: '创建房间失败' })
          }
          socket.emit('error', { message: '创建房间失败' })
        }
      })

      // 加入房间
      socket.on('join_room', async (data, callback) => {
        try {
          const room = await this.getGameRoom(data.roomCode)
          if (!room) {
            callback({ success: false, error: '房间不存在' })
            return
          }

          if (room.current_players >= room.max_players) {
            callback({ success: false, error: '房间已满' })
            return
          }

          if (room.status !== 'waiting') {
            callback({ success: false, error: '游戏已开始' })
            return
          }

          socket.join(data.roomCode)
          this.playerRooms.set(socket.id, data.roomCode)
          // 更新用户到socket的映射
          this.userToSocket.set(data.userId, socket.id)

          // 更新游戏状态
          let gameState = this.gameStates.get(data.roomCode)
          if (!gameState) {
            // 如果游戏状态不存在，创建一个初始状态
            gameState = {
              roomCode: data.roomCode,
              gameMode: room.game_mode,
              players: [],
              currentRound: 0,
              maxRounds: 5,
              targetCard: null,
              gameStatus: 'waiting',
              roundStartTime: null,
              timeLimit: 60000,
              targetsOnTable: [],  // 🔧 初始化目标牌数组
              toolsOnTable: []     // 🔧 初始化工具牌数组
            }
            this.gameStates.set(data.roomCode, gameState)
          }
          
          // 🔧 修复重复玩家问题：检查用户是否已在房间中
          const existingPlayer = gameState.players.find(p => p.userId === data.userId)
          if (existingPlayer) {
            console.log(`用户 ${data.userId} 已在房间 ${data.roomCode} 中，更新连接信息`)
            // 更新现有玩家的连接信息
            existingPlayer.socketId = socket.id
            existingPlayer.connectionStatus = 'connected'
            this.userToSocket.set(data.userId, socket.id)
          } else {
            console.log(`添加新玩家 ${data.userId} 到房间 ${data.roomCode}`)
            // 添加新玩家
            gameState.players.push({
              userId: data.userId,
              socketId: socket.id,
              nickname: data.nickname,
              isReady: false,
              score: 0,
              wonCards: [],
              handCards: [],
              connectionStatus: 'connected'
            })
          }

          // 添加玩家到数据库
          await this.addPlayerToRoom(room.id, data.userId)

          // 通知房间内所有玩家
          this.io.to(data.roomCode).emit('player_joined', {
            player: { userId: data.userId, nickname: data.nickname },
            gameState
          })

          callback({ success: true, room, gameState })
        } catch (error) {
          callback({ success: false, error: '加入房间失败' })
        }
      })

      // 玩家准备
      socket.on('player_ready', async (data, callback) => {
        try {
          const roomCode = this.playerRooms.get(socket.id)
          if (!roomCode) {
            callback({ success: false, error: '未在房间中' })
            return
          }

          const gameState = this.gameStates.get(roomCode)
          if (!gameState) {
            callback({ success: false, error: '游戏状态不存在' })
            return
          }

          // 更新玩家准备状态
          const player = gameState.players.find(p => p.socketId === socket.id)
          if (player) {
            player.isReady = true
            await this.updatePlayerReady(roomCode, data.userId, true)
          }

          // 检查是否所有玩家都准备好了
          console.log(`[DEBUG] 准备状态检查，房间: ${roomCode}`)
          console.log(`[DEBUG] 玩家总数: ${gameState.players.length}`)
          gameState.players.forEach((p, index) => {
            console.log(`[DEBUG] 玩家${index + 1}: ${p.nickname}, isReady: ${p.isReady}, socketId: ${p.socketId}`)
          })
          
          const allReady = gameState.players.every(p => p.isReady) && gameState.players.length >= 2
          console.log(`[DEBUG] 所有玩家都准备好了: ${allReady}`)
          
          if (allReady) {
            console.log(`[DEBUG] 触发游戏开始，房间: ${roomCode}`)
            await this.startGame(roomCode)
          } else {
            console.log(`[DEBUG] 游戏未开始：allReady=${allReady}, 玩家数=${gameState.players.length}`)
          }

          this.io.to(roomCode).emit('game_state_update', gameState)
          callback({ success: true })
        } catch (error) {
          callback({ success: false, error: '准备失败' })
        }
      })

      // 添加虚拟对手
      socket.on('add_bot_player', async (data, callback) => {
        console.log(`[DEBUG] 收到add_bot_player请求，socket: ${socket.id}`)
        try {
          const roomCode = this.playerRooms.get(socket.id)
          if (!roomCode) {
            console.log(`[DEBUG] 玩家不在房间中，socket: ${socket.id}`)
            callback({ success: false, error: '未在房间中' })
            return
          }

          // 获取当前用户ID（通过房间中的玩家信息）
          const gameState = this.gameStates.get(roomCode)
          if (!gameState) {
            callback({ success: false, error: '游戏状态不存在' })
            return
          }
          
          const currentPlayer = gameState.players.find(p => p.socketId === socket.id)
          if (!currentPlayer) {
            callback({ success: false, error: '玩家不在游戏中' })
            return
          }

          // 🔧 修复连接验证：允许连接ID不匹配时更新连接
          const activeSocketId = this.userToSocket.get(currentPlayer.userId)
          if (activeSocketId !== socket.id) {
            console.log(`⚠️ add_bot_player连接ID不匹配，但允许继续: 用户${currentPlayer.userId} 活跃连接:${activeSocketId} 当前连接:${socket.id}`)
            // 更新为当前连接ID
            this.userToSocket.set(currentPlayer.userId, socket.id)
            currentPlayer.socketId = socket.id
            console.log(`✅ 已更新用户${currentPlayer.userId}的连接ID为${socket.id}`)
          }

          console.log(`[DEBUG] 开始添加虚拟对手，房间: ${roomCode}`)
          
          await this.addBotPlayer(roomCode)
          console.log(`[DEBUG] 虚拟对手添加完成，房间: ${roomCode}`)
          if (callback && typeof callback === 'function') {
            callback({ success: true })
          }
        } catch (error) {
          console.error('添加虚拟对手错误:', error)
          if (callback && typeof callback === 'function') {
            callback({ success: false, error: '添加虚拟对手失败' })
          }
        }
      })

      // 开始游戏 (允许单人开始，自动添加虚拟对手)
      socket.on('start_game', async (callback) => {
        try {
          console.log(`[DEBUG] *** 收到start_game事件! Socket: ${socket.id} ***`)
          console.log(`收到开始游戏请求，来自socket: ${socket.id}`)
          
          const roomCode = this.playerRooms.get(socket.id)
          if (!roomCode) {
            callback({ success: false, error: '未在房间中' })
            return
          }

          // 获取当前用户ID并验证活跃连接
          const gameState = this.gameStates.get(roomCode)
          if (!gameState) {
            callback({ success: false, error: '游戏状态不存在' })
            return
          }
          
          const currentPlayer = gameState.players.find(p => p.socketId === socket.id)
          if (!currentPlayer) {
            callback({ success: false, error: '玩家不在游戏中' })
            return
          }

          // 🔧 临时移除严格连接验证，修复游戏启动问题
          const activeSocketId = this.userToSocket.get(currentPlayer.userId)
          if (activeSocketId !== socket.id) {
            console.log(`⚠️ 连接ID不匹配，但允许继续: 用户${currentPlayer.userId} 活跃连接:${activeSocketId} 当前连接:${socket.id}`)
            // 更新为当前连接ID
            this.userToSocket.set(currentPlayer.userId, socket.id)
            currentPlayer.socketId = socket.id
            console.log(`✅ 已更新用户${currentPlayer.userId}的连接ID为${socket.id}`)
          }

          // 使用房间级别的防重复机制
          if (this.roomStartingGameStatus.get(roomCode)) {
            console.log('房间正在开始游戏，忽略重复请求')
            callback({ success: false, error: '游戏正在启动中，请稍候' })
            return
          }

          this.roomStartingGameStatus.set(roomCode, true)
          
          try {
            await this.startGameWithBots(roomCode)
            console.log(`开始游戏完成，房间: ${roomCode}`)
            if (callback && typeof callback === 'function') {
              callback({ success: true })
            }
          } finally {
            this.roomStartingGameStatus.set(roomCode, false)
          }
        } catch (error) {
          console.error('开始游戏错误:', error)
          if (callback && typeof callback === 'function') {
            callback({ success: false, error: '开始游戏失败' })
          }
        }
      })

      // 提交答案
      socket.on('submit_answer', async (data, callback) => {
        try {
          const roomCode = this.playerRooms.get(socket.id)
          if (!roomCode) {
            callback({ success: false, error: '未在房间中' })
            return
          }

          const result = await this.processAnswer(roomCode, socket.id, data)
          callback({ success: true, result })
        } catch (error) {
          callback({ success: false, error: '提交答案失败' })
        }
      })

      // 跳过回合
      socket.on('pass_turn', async (data, callback) => {
        try {
          const roomCode = this.playerRooms.get(socket.id)
          if (!roomCode) {
            callback({ success: false, error: '未在房间中' })
            return
          }

          const gameState = this.gameStates.get(roomCode)
          if (!gameState) {
            callback({ success: false, error: '游戏状态不存在' })
            return
          }

          // 获取当前玩家
          const currentPlayer = gameState.players.find(p => p.socketId === socket.id)
          if (!currentPlayer) {
            callback({ success: false, error: '玩家不存在' })
            return
          }

          // 检查是否是当前玩家的回合
          if (gameState.currentPlayerId !== currentPlayer.userId) {
            callback({ success: false, error: '不是您的回合' })
            return
          }

          console.log(`玩家 ${currentPlayer.nickname} 跳过回合`)

          // 🔧 修复：在跳过时记录到跳过追踪器 
          if (!gameState.roundSkipTracker) {
            gameState.roundSkipTracker = []
          }
          const currentIndex = gameState.players.findIndex(p => p.userId === gameState.currentPlayerId)
          if (currentIndex !== -1 && !gameState.roundSkipTracker.includes(currentIndex)) {
            gameState.roundSkipTracker.push(currentIndex)
            console.log(`[SKIP_TRACK_HUMAN] 记录玩家${currentIndex}跳过，当前跳过: ${gameState.roundSkipTracker.length}/${gameState.players.length}`)
          }

          // 检查是否所有玩家都跳过了
          if (gameState.roundSkipTracker.length >= gameState.players.length) {
            if (this.roomAdvancingRound.get(roomCode)) {
              callback({ success: true })
              return
            }
            this.roomAdvancingRound.set(roomCode, true)
            try {
              await this.startGuizeNewRound(roomCode)
            } finally {
              this.roomAdvancingRound.delete(roomCode)
            }
            callback({ success: true })
            return
          }

          // 切换到下一个玩家
          await this.nextPlayerTurn(roomCode)
          
          callback({ success: true })
        } catch (error) {
          console.error('跳过回合错误:', error)
          callback({ success: false, error: '跳过回合失败' })
        }
      })

      // 离开房间
      socket.on('leave_room', async (callback) => {
        try {
          await this.handlePlayerLeave(socket.id, true) // isVoluntary = true
          callback({ success: true })
        } catch (error) {
          callback({ success: false, error: '离开房间失败' })
        }
      })

      // 断线处理已经在上面定义了，删除重复代码
    })
  }

  // 清理玩家连接的内部方法
  private cleanupPlayerConnection(socketId: string): void {
    // 🔧 修复核心BUG：断线时不删除用户映射和游戏状态，只标记为disconnected
    console.log(`🔄 客户端断开连接: ${socketId} - 标记为断开状态但保留游戏数据`)
    
    const roomCode = this.playerRooms.get(socketId)
    if (roomCode) {
      const gameState = this.gameStates.get(roomCode)
      if (gameState) {
        // 找到断开连接的玩家，标记为断开状态而不是删除
        const player = gameState.players.find(p => p.socketId === socketId)
        if (player) {
          console.log(`🔄 标记玩家 ${player.nickname} 为断开状态，保留游戏数据`)
          player.connectionStatus = 'disconnected'
          // 不删除玩家，只是标记断开状态，等待重连
          
          // 通知其他玩家某位玩家断开连接
          this.io.to(roomCode).emit('player_disconnected', {
            player: { userId: player.userId, nickname: player.nickname },
            gameState,
            message: `${player.nickname} 连接中断，等待重连...`
          })
        }
      }
    }
    
    // 🚨 重要修复：不立即清理映射，保留以便重连
    // this.userToSocket.delete(userId) - 保留映射
    // this.playerRooms.delete(socketId) - 保留房间映射
    // this.handlePlayerLeave(socketId) - 不调用离开处理
    
    console.log(`🔄 连接清理完成，游戏状态已保留等待重连`)
  }

  private generateRoomCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
  }

  private async createGameRoom(roomCode: string, gameMode: string, creatorId: number, gradeId?: string, entryFee?: number): Promise<GameRoom> {
    const result = await executeQuery<any>(`
      INSERT INTO game_rooms (room_code, game_mode, creator_id, current_players, grade_id, entry_fee) 
      VALUES (?, ?, ?, 1, ?, ?)
    `, [roomCode, gameMode, creatorId, gradeId || 'lobby', entryFee || 0])

    const room = await executeQuery<GameRoom[]>(`
      SELECT * FROM game_rooms WHERE room_code = ?
    `, [roomCode])

    return room[0]
  }

  private async getGameRoom(roomCode: string): Promise<GameRoom | null> {
    const rooms = await executeQuery<GameRoom[]>(`
      SELECT * FROM game_rooms WHERE room_code = ?
    `, [roomCode])

    return rooms.length > 0 ? rooms[0] : null
  }

  private async addPlayerToRoom(roomId: number, userId: number): Promise<void> {
    await executeQuery(`
      INSERT INTO room_players (room_id, user_id, player_order) 
      VALUES (?, ?, (SELECT COALESCE(MAX(player_order), 0) + 1 FROM room_players rp WHERE rp.room_id = ?))
    `, [roomId, userId, roomId])

    await executeQuery(`
      UPDATE game_rooms SET current_players = current_players + 1 WHERE id = ?
    `, [roomId])
  }

  private async updatePlayerReady(roomCode: string, userId: number, isReady: boolean): Promise<void> {
    await executeQuery(`
      UPDATE room_players rp 
      JOIN game_rooms gr ON rp.room_id = gr.id 
      SET rp.is_ready = ? 
      WHERE gr.room_code = ? AND rp.user_id = ?
    `, [isReady, roomCode, userId])
  }

  private async startGame(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    console.log(`[DEBUG] 开始游戏流程，房间: ${roomCode}`)

    // 从数据库读取超时设置
    try {
      const settingsRows = await executeQuery<any[]>('SELECT timeout_seconds FROM settings WHERE room_level = ? LIMIT 1', [(gameState as any).gradeId || 'lobby'] )
      if (settingsRows && settingsRows.length > 0) {
        gameState.timeLimit = settingsRows[0].timeout_seconds || 25
        console.log(`[SETTINGS] 从数据库读取超时时间: ${gameState.timeLimit}秒`)
      } else {
        gameState.timeLimit = 25 // 默认25秒
        console.log(`[SETTINGS] 使用默认超时时间: ${gameState.timeLimit}秒`)
      }
    } catch (error) {
      console.error('[SETTINGS] 读取超时设置失败，使用默认值:', error)
      gameState.timeLimit = 25
    }

    // 🪙 guize.md规则8：收取入场费并创建奖池
    console.log(`[KAMA_COIN] 开始收取入场费，房间: ${roomCode}`)
    const entryFeeResult = await this.collectEntryFees(roomCode, gameState)
    if (!entryFeeResult.success) {
      console.error(`[KAMA_COIN] 收取入场费失败: ${entryFeeResult.error}`)
      // 游戏无法开始，通知所有玩家
      this.io.to(roomCode).emit('error', {
        message: `游戏无法开始：${entryFeeResult.error}`
      })
      return
    }
    console.log(`[KAMA_COIN] 入场费收取成功，奖池: ${entryFeeResult.prizePool} 卡玛币`)

    // 更新房间状态为游戏中
    await executeQuery(`
      UPDATE game_rooms SET status = 'playing' WHERE room_code = ?
    `, [roomCode])

    // 为每个玩家分发工具牌
    try {
      await this.dealCards(roomCode)
    } catch (error) {
      console.error(`[ERROR] 发牌失败，房间 ${roomCode}:`, error)
      // 即使发牌失败也继续游戏，避免卡死
    }

    // 开始第一轮（正常轮次，不触发“新一轮”弃置与再发）
    await this.startNewRound(roomCode)

    // 关键修复：发送游戏状态更新给所有客户端
    const updatedGameState = this.gameStates.get(roomCode)
    if (updatedGameState) {
      console.log(`[DEBUG] 发送游戏状态更新，房间: ${roomCode}`)
      console.log(`[DEBUG] targetsOnTable数量: ${updatedGameState.targetsOnTable?.length || 0}`)
      console.log(`[DEBUG] toolsOnTable数量: ${updatedGameState.toolsOnTable?.length || 0}`)
      console.log(`[DEBUG] gameState.targetsOnTable:`, JSON.stringify(updatedGameState.targetsOnTable, null, 2))
      this.io.to(roomCode).emit('game_state_update', updatedGameState)
    }
  }

  private async dealCards(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) {
      console.error(`[ERROR] dealCards: 游戏状态不存在，房间 ${roomCode}`)
      return
    }

    console.log(`[DEAL] 开始发牌，房间 ${roomCode}，玩家数量: ${gameState.players.length}`)

    // 获取工具牌 (MySQL语法)
    let toolCards: ToolCard[] = []
    try {
      if (!gameState.dealtToolIds) gameState.dealtToolIds = new Set()
      const dealtList = Array.from(gameState.dealtToolIds).join(',') || '0'
      toolCards = await executeQuery<ToolCard[]>(`
        SELECT * FROM tool_cards 
        WHERE id NOT IN (${dealtList})
        ORDER BY RAND()
      `)
      console.log(`[DEAL] 获取到 ${toolCards.length} 张工具牌`)
    } catch (error) {
      console.error(`[ERROR] 获取工具牌失败:`, error)
      throw new Error(`获取工具牌失败: ${error.message}`)
    }

    // 获取目标牌 (MySQL语法)  
    let targetCards: TargetCard[] = []
    try {
      targetCards = await executeQuery<TargetCard[]>(`
        SELECT * FROM target_cards ORDER BY RAND() LIMIT 4
      `)
      console.log(`[DEAL] 获取到 ${targetCards.length} 张目标牌`)
    } catch (error) {
      console.error(`[ERROR] 获取目标牌失败:`, error)
      throw new Error(`获取目标牌失败: ${error.message}`)
    }

    if (!toolCards || toolCards.length === 0) {
      throw new Error('数据库中没有工具牌数据')
    }
    
    if (!targetCards || targetCards.length === 0) {
      throw new Error('数据库中没有目标牌数据')
    }

    // 根据guize.md规则：布置目标区：随机取4张目标牌，并排放在桌面中央
    gameState.targetsOnTable = targetCards // 4张目标卡
    
    // 清空桌面工具卡 - 根据规则，没有桌面工具卡，只有玩家手牌
    gameState.toolsOnTable = []

    // 为每个玩家分发手牌 - 根据guize.md规则：每位玩家头像旁发1张工具牌作为起始手牌
    gameState.players.forEach((player, index) => {
      if (index < toolCards.length) {
        player.handCards = [toolCards[index]] // 每人只发1张工具牌
        console.log(`玩家 ${player.nickname}: 起始手牌 ${toolCards[index].value}${toolCards[index].is_king ? '(王牌)' : ''}`)
        gameState.dealtToolIds!.add(toolCards[index].id)
      } else {
        player.handCards = []
        console.log(`玩家 ${player.nickname}: 没有分配到手牌`)
      }
    })

    gameState.gameStatus = 'playing'
    
    // 🎯 规则4.3：决定起始玩家（数字最大，王牌最大，平局按花色红>蓝>黑）
    const startingPlayer = this.determineStartingPlayer(gameState)
    gameState.currentPlayerId = startingPlayer?.userId || gameState.players[0]?.userId || 0
    console.log(`[规则4.3] 起始玩家: ${startingPlayer?.nickname}，手牌: ${startingPlayer?.handCards?.[0]?.value}${startingPlayer?.handCards?.[0]?.is_king ? '(王牌)' : ''} ${startingPlayer?.handCards?.[0]?.color}`)
    
    console.log(`发牌完成 - 目标卡: ${gameState.targetsOnTable.length}, 玩家数: ${gameState.players.length}`)
    console.log(`所有玩家手牌:`, gameState.players.map(p => ({ name: p.nickname, cards: p.handCards?.length || 0 })))
    
    this.io.to(roomCode).emit('cards_dealt', {
      gameState,
      message: '卡牌已发放，游戏开始！每人1张起始手牌，需要使用所有人的手牌进行计算。'
    })
    
    // 🔧 关键修复：如果起始玩家是AI，立即触发其行动
    if (startingPlayer?.socketId?.startsWith('bot_')) {
      console.log(`[START] 起始玩家是AI (${startingPlayer.nickname})，触发AI行动`)
      setTimeout(() => {
        this.handleBotTurn(roomCode, startingPlayer)
      }, 2000) // 延迟2秒让前端有时间显示游戏界面
    } else {
      console.log(`[START] 起始玩家是人类 (${startingPlayer?.nickname})`)
    }
  }

  private async startNewRound(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    gameState.currentRound++

    // 获取随机目标牌
    const targetCards = await executeQuery<TargetCard[]>(`
      SELECT * FROM target_cards ORDER BY RAND() LIMIT 1
    `)

    gameState.targetCard = targetCards[0]
    gameState.roundStartTime = Date.now()

    // 重置玩家状态
    gameState.players.forEach((player, index) => {
      player.isCurrentPlayer = index === (gameState.currentRound - 1) % gameState.players.length
    })


    // 同步当前出手玩家ID，避免仅设置 isCurrentPlayer 而未更新 currentPlayerId
    const startIndex = (gameState.currentRound - 1) % gameState.players.length
    gameState.currentPlayerId = gameState.players[startIndex]?.userId

    // 新一回合开始时清空跳过追踪器
    gameState.roundSkipTracker = []
    this.io.to(roomCode).emit('new_round_started', {
      round: gameState.currentRound,
      targetCard: gameState.targetCard,
      gameState,
      timeLimit: gameState.timeLimit
    })

    // 清除之前的计时器（如果存在）
    const existingTimer = this.roundTimers.get(roomCode)
    if (existingTimer) {
      clearTimeout(existingTimer)
      this.roundTimers.delete(roomCode)
    }

    // 设置新的回合超时计时器
    const newTimer = setTimeout(() => {
      this.handleRoundTimeout(roomCode)
    }, gameState.timeLimit * 1000)

    // 保存计时器引用
    this.roundTimers.set(roomCode, newTimer)
  }

  // 🔧 新增：根据guize.md规则实现正确的新一轮逻辑 (规则 5.3-5.4)
  private async startGuizeNewRound(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    console.log(`[GUIZE_NEW_ROUND] 开始新一轮，房间: ${roomCode}`)
    
    // 根据guize.md规则 5.3：将每人手里剩下的工具牌移到桌上目标牌的下方
    const remainingHandCards: ToolCard[] = []
    gameState.players.forEach(player => {
      if (player.handCards && player.handCards.length > 0) {
        remainingHandCards.push(...player.handCards)
        console.log(`[GUIZE_NEW_ROUND] 玩家 ${player.nickname} 手牌移到桌面: ${player.handCards.map(c => c.value).join(', ')}`)
        player.handCards = [] // 清空手牌
      }
    })

    // 将剩余手牌移到桌面工具牌区域
    gameState.toolsOnTable = [...(gameState.toolsOnTable || []), ...remainingHandCards]
    console.log(`[GUIZE_NEW_ROUND] 桌面工具牌总数: ${gameState.toolsOnTable.length}`)

    // 初始化已使用的目标牌追踪（如果不存在）
    if (!gameState.usedTargetIds) gameState.usedTargetIds = new Set()
    // 移除：不再需要追踪已使用的工具牌，因为工具牌可以重复使用
    
    // 记录桌面上已有的目标牌ID
    gameState.targetsOnTable.forEach(card => gameState.usedTargetIds!.add(card.id))

    // 根据guize.md规则 5.4：先补齐第一行4张目标牌（从未使用的牌中抽取）
    while (gameState.targetsOnTable.length < 4) {
      const usedIdsList = Array.from(gameState.usedTargetIds).join(',') || '0'
      const newTargetCards = await executeQuery<TargetCard[]>(`
        SELECT * FROM target_cards 
        WHERE id NOT IN (${usedIdsList})
        ORDER BY RAND() LIMIT 1
      `)
      
      if (newTargetCards.length > 0) {
        gameState.targetsOnTable.push(newTargetCards[0])
        gameState.usedTargetIds.add(newTargetCards[0].id)
        console.log(`[GUIZE_NEW_ROUND] 补充目标牌: ${newTargetCards[0].value}`)
      } else {
        console.log(`[GUIZE_NEW_ROUND] 目标牌堆已空`)
        break
      }
    }

    // 根据guize.md规则 5.4：然后每人头像旁边再各发一张工具牌
    // 修复：不再排除已使用的牌，工具牌可以重复使用
    const newToolCards = await executeQuery<ToolCard[]>(`
      SELECT * FROM tool_cards 
      ORDER BY RAND() LIMIT ${gameState.players.length}
    `)
    if (!gameState.dealtToolIds) gameState.dealtToolIds = new Set()
    const cardsToDeal = newToolCards.filter(c => !gameState.dealtToolIds!.has(c.id))

    let canDealNewCards = true
    gameState.players.forEach((player, index) => {
      if (index < cardsToDeal.length) {
        const card = cardsToDeal[index]
        player.handCards = [card]
        if (!gameState.dealtToolIds) gameState.dealtToolIds = new Set()
        gameState.dealtToolIds!.add(card.id)
        // 移除：不再需要追踪已使用的工具牌ID
        console.log(`[GUIZE_NEW_ROUND] 玩家 ${player.nickname} 新手牌: ${cardsToDeal[index].value}${cardsToDeal[index].is_king ? '(王牌)' : ''}`)
      } else {
        player.handCards = []
        canDealNewCards = false
        console.log(`[GUIZE_NEW_ROUND] 工具牌牌堆不足，玩家 ${player.nickname} 无手牌`)
      }
    })
    
    // 🎯 关键：检查guize.md游戏结束条件
    if (!canDealNewCards || cardsToDeal.length === 0) {
      console.log(`[GAME_END_CHECK] 所有牌已发完，检查游戏结束条件...`)
      const isGameOver = await this.checkGameEndCondition(roomCode)
      if (isGameOver) {
        return // 游戏已结束，不需要继续新一轮
      }
    }

    // 重置跳过追踪器
    gameState.roundSkipTracker = []
    
    // 重置当前玩家为第一个
    gameState.currentPlayerId = gameState.players[0]?.userId || 0

    console.log(`[GUIZE_NEW_ROUND] 新一轮开始 - 目标牌: ${gameState.targetsOnTable.length}张, 桌面工具牌: ${gameState.toolsOnTable.length}张`)

    // 发送状态更新
    this.io.to(roomCode).emit('game_state_update', gameState)
    this.io.to(roomCode).emit('new_round_started', {
      message: '所有玩家无法计算，开启新一轮！每人获得新手牌，可使用桌面所有工具牌。',
      targetsOnTable: gameState.targetsOnTable.length,
      toolsOnTable: gameState.toolsOnTable.length,
      gameState
    })

    // 继续游戏流程，让当前玩家行动
    console.log(`[GUIZE_NEW_ROUND] 新一轮开始，继续游戏流程`)
    await this.nextPlayerTurn(roomCode)
  }
  
  // 🎯 实现guize.md游戏结束条件检查
  private async checkGameEndCondition(roomCode: string): Promise<boolean> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return false

    console.log(`[GAME_END_CHECK] 检查游戏结束条件，房间: ${roomCode}`)
    
    // 条件1：检查是否还有未使用的目标牌
    const usedTargetIds = Array.from(gameState.usedTargetIds || []).join(',') || '0'
    
    const remainingTargets = await executeQuery<TargetCard[]>(`
      SELECT COUNT(*) as count FROM target_cards WHERE id NOT IN (${usedTargetIds})
    `)
    
    // 规则2：工具牌堆是否发完（依据本局已发出集合，不回库）
    const totalToolRows = await executeQuery<any[]>(`SELECT COUNT(*) as count FROM tool_cards`)
    const totalToolCount = Number((totalToolRows[0] as any).count) || 0
    const dealtCount = (gameState as any).dealtToolIds ? (gameState as any).dealtToolIds.size : 0
    const hasRemainingTools = dealtCount < totalToolCount

    // 工具牌可以重复使用，所以总是有剩余的工具牌（27张）
    // remainingTools query removed; using dealtToolIds
    
    
    
    const hasRemainingCards = (remainingTargets[0] as any).count > 0 || hasRemainingTools
    console.log(`[GAME_END_CHECK] 剩余目标牌: ${(remainingTargets[0] as any).count}, 已发工具牌/总数: ${dealtCount}/${totalToolCount}`)
    
    if (hasRemainingCards) {
      console.log(`[GAME_END_CHECK] 仍有剩余牌，游戏继续`)
      return false // 还有牌，游戏继续
    }
    
    // 条件2：检查桌面所有目标牌是否都无法用现有工具牌计算
    const allToolCards = [...(gameState.toolsOnTable || [])]
    gameState.players.forEach(player => {
      if (player.handCards) allToolCards.push(...player.handCards)
    })
    
    console.log(`[GAME_END_CHECK] 检查${gameState.targetsOnTable.length}张目标牌是否可计算，可用工具牌: ${allToolCards.length}张`)
    
    let canCalculateAny = false
    for (const targetCard of gameState.targetsOnTable) {
      if (this.canCalculateTarget(targetCard, allToolCards)) {
        canCalculateAny = true
        console.log(`[GAME_END_CHECK] 目标牌 ${targetCard.value} 仍可计算`)
        break
      }
    }
    
    if (canCalculateAny) {
      console.log(`[GAME_END_CHECK] 仍有目标牌可计算，游戏继续`)
      return false // 仍有牌可以计算
    }
    
    // 🎯 符合guize.md游戏结束条件：所有牌已发完 且 桌面目标牌都无法计算
    console.log(`[GAME_END] 符合guize.md结束条件：牌堆空 + 无法计算，开始计分！`)
    await this.endGameWithScoring(roomCode)
    return true
  }
  
  // 检查目标牌是否可以用工具牌计算出来（简化版算法）
  private canCalculateTarget(target: TargetCard, toolCards: ToolCard[]): boolean {
    if (toolCards.length < 2) return false
    
    const targetValue = target.value
    
    // 简化算法：检查基本的两卡组合
    for (let i = 0; i < toolCards.length; i++) {
      for (let j = i + 1; j < toolCards.length; j++) {
        const card1 = toolCards[i]
        const card2 = toolCards[j]
        
        // 处理王牌（0值可以变成2-9）
        const values1 = card1.is_king ? [2,3,4,5,6,7,8,9] : [card1.value]
        const values2 = card2.is_king ? [2,3,4,5,6,7,8,9] : [card2.value]
        
        for (const v1 of values1) {
          for (const v2 of values2) {
            if (v1 + v2 === targetValue || 
                v1 - v2 === targetValue || v2 - v1 === targetValue ||
                v1 * v2 === targetValue || 
                (v2 !== 0 && v1 / v2 === targetValue) || 
                (v1 !== 0 && v2 / v1 === targetValue)) {
              return true
            }
          }
        }
      }
    }
    
    return false
  }
  
  // 游戏结束并计分
  private async endGameWithScoring(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return
    
    console.log(`[GAME_SCORING] 开始计分，房间: ${roomCode}`)
    
    // 计算最终得分
    const finalScores = gameState.players.map(player => ({
      nickname: player.nickname,
      score: player.score || 0,
      wonCards: player.wonCards?.length || 0
    })).sort((a, b) => b.score - a.score)
    
    console.log(`[GAME_SCORING] 最终排名:`, finalScores)
    
    // 发送游戏结束事件
    this.io.to(roomCode).emit('game_over', {
      message: '游戏结束！所有牌已发完，且桌面目标牌都无法计算。',
      reason: 'guize_rule_complete',
      finalScores,
      gameState
    })
    
    // 调用原有的结束游戏逻辑
    await this.endGame(roomCode)
  }

  private async processAnswer(roomCode: string, socketId: string, answerData: any): Promise<any> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return { error: '游戏状态不存在' }

    const player = gameState.players.find(p => p.socketId === socketId)
    if (!player) {
      return { error: '玩家不存在' }
    }

    // 检查是否是当前玩家的回合
    if (gameState.currentPlayerId !== player.userId) {
      return { error: '不是您的回合' }
    }

    console.log('处理玩家解答:', {
      player: player.nickname,
      answerData,
      currentTargets: gameState.targetsOnTable?.length || 0
    })

    // 🎯 规则5.1验证：至少2张至多3张工具牌的约束检查
    const usedCardIds = answerData.usedCardIds || []
    if (usedCardIds.length < 2) {
      return { error: '根据guize.md规则5.1，至少需要使用2张工具牌进行计算' }
    }
    if (usedCardIds.length > 3) {
      return { error: '根据guize.md规则5.1，最多只能使用3张工具牌进行计算' }
    }
    console.log(`[规则5.1] 玩家使用了 ${usedCardIds.length} 张工具牌，符合2-3张约束`)

    // 验证目标卡是否存在
    const targetCard = gameState.targetsOnTable?.find(t => t.id === answerData.targetCardId)
    if (!targetCard) {
      return { error: '目标卡不存在' }
    }

    // 验证计算是否正确
    try {
      // 🔧 修复：前端已正确处理王牌转换，后端只需要处理运算符替换
      let cleanExpression = answerData.expression.replace(/×/g, '*').replace(/÷/g, '/')
      
      // 🚫 修复：移除不可见字符和多余空格
      cleanExpression = cleanExpression.replace(/[^\d\+\-\*\/\(\)\s\.]/g, '').trim()
      
      console.log(`[CALC] 原始表达式: "${answerData.expression}"`)
      console.log(`[CALC] 表达式字节: [${Array.from(answerData.expression).map(c => c.charCodeAt(0)).join(', ')}]`)
      console.log(`[CALC] 清理后: "${cleanExpression}"`)
      
      const result = eval(cleanExpression)

      if (Math.abs(result - targetCard.value) < 0.001) {
        // 计算正确，玩家获得目标卡
        console.log(`玩家 ${player.nickname} 计算正确: ${answerData.expression} = ${result}`)

        // 更新玩家分数和获得的卡片
        const playerIndex = gameState.players.findIndex(p => p.userId === player.userId)
        if (playerIndex !== -1) {
          gameState.players[playerIndex].score = (gameState.players[playerIndex].score || 0) + targetCard.value
          if (!gameState.players[playerIndex].wonCards) {
            gameState.players[playerIndex].wonCards = []
          }
          gameState.players[playerIndex].wonCards.push(targetCard)
        }

        // 从桌面移除获得的目标卡
        gameState.targetsOnTable = gameState.targetsOnTable?.filter(t => t.id !== targetCard.id) || []
        
        // 🔧 根据guize.md规则：补充目标牌维持4张
        console.log(`[TARGET_REPLENISH] 当前桌面目标牌数量: ${gameState.targetsOnTable.length}`)
        if (gameState.targetsOnTable.length < 4) {
          try {
            const newTargetCards = await executeQuery<TargetCard[]>(`
              SELECT * FROM target_cards 
              WHERE id NOT IN (${Array.from(gameState.usedTargetIds || new Set()).concat(gameState.targetsOnTable.map(c => c.id)).join(',') || '0'})
              ORDER BY RAND() LIMIT 1
            `)
            
            if (newTargetCards.length > 0) {
              gameState.targetsOnTable.push(newTargetCards[0])
              console.log(`[TARGET_REPLENISH] 补充新目标牌: ${newTargetCards[0].value}, 现在共${gameState.targetsOnTable.length}张`)
            } else {
              console.log(`[TARGET_REPLENISH] 牌堆已空，无法补充目标牌`)
            }
          } catch (error) {
            console.log(`[TARGET_REPLENISH] 补充目标牌失败:`, error)
          }
        }

        // 🂯 按照guize.md规则5.2：将使用过的工具牌放入弃牌堆
        const usedCardIds = answerData.usedCardIds || []
        const usedCards: ToolCard[] = []
        
        // 初始化弃牌堆
        if (!gameState.discardPile) gameState.discardPile = []
        
        // 从所有玩家手牌中移除使用过的工具牌
        gameState.players.forEach(p => {
          if (p.handCards) {
            const originalLength = p.handCards.length
            const removedCards = p.handCards.filter(card => usedCardIds.includes(card.id))
            p.handCards = p.handCards.filter(card => !usedCardIds.includes(card.id))
            if (p.handCards.length < originalLength) {
              usedCards.push(...removedCards)
              console.log(`[规则5.2] 从 ${p.nickname} 手牌移除工具牌: ${removedCards.map(c => c.value).join(', ')}`)
            }
          }
        })
        
        // 从桌面工具牌中移除使用过的牌
        if (gameState.toolsOnTable) {
          const originalLength = gameState.toolsOnTable.length
          const removedCards = gameState.toolsOnTable.filter(card => usedCardIds.includes(card.id))
          gameState.toolsOnTable = gameState.toolsOnTable.filter(card => !usedCardIds.includes(card.id))
          if (gameState.toolsOnTable.length < originalLength) {
            usedCards.push(...removedCards)
            console.log(`[规则5.2] 从桌面工具牌移除: ${removedCards.map(c => c.value).join(', ')}`)
          }
        }
        
        // 将使用过的工具牌放入弃牌堆
        gameState.discardPile.push(...usedCards)
        console.log(`[规则5.2] 将 ${usedCards.length} 张工具牌放入弃牌堆，弃牌堆现有: ${gameState.discardPile.length}张`)

        // 广播答案结果
        this.io.to(roomCode).emit('answer_result', {
          player: player.nickname,
          isCorrect: true,
          score: gameState.players[playerIndex].score,
          targetCard: targetCard,
          expression: answerData.expression,
          result: result
        })

        // 更新游戏状态
        console.log(`[DEBUG] Sending game_state_update - player wonCards:`, gameState.players[playerIndex].wonCards)
        this.io.to(roomCode).emit('game_state_update', gameState)

        // 检查游戏是否结束
        if (!gameState.targetsOnTable || gameState.targetsOnTable.length === 0) {
          console.log('所有目标卡已被获得，游戏结束')
          await this.endGame(roomCode)
        } else {
          // 转到下一个玩家
          setTimeout(() => {
            this.nextPlayerTurn(roomCode)
          }, 2000)
        }

        return { isCorrect: true, score: gameState.players[playerIndex].score, targetCard }
      } else {
        // 计算错误
        console.log(`玩家 ${player.nickname} 计算错误: ${answerData.expression} = ${result}, 目标值: ${targetCard.value}`)

        this.io.to(roomCode).emit('answer_result', {
          player: player.nickname,
          isCorrect: false,
          expression: answerData.expression,
          result: result,
          targetValue: targetCard.value
        })

        // 转到下一个玩家
        setTimeout(() => {
          this.nextPlayerTurn(roomCode)
        }, 1000)

        return { isCorrect: false, error: `计算错误: ${answerData.expression} = ${result}，目标值: ${targetCard.value}` }
      }
    } catch (error) {
      console.error('计算表达式错误:', error)
      return { error: '计算表达式无效' }
    }
  }

  private validateAnswer(answerData: any, targetCard: TargetCard | null): boolean {
    if (!targetCard) return false
    
    const { toolCards, operator, result } = answerData
    if (!toolCards || toolCards.length < 2) return false

    let calculated = toolCards[0].value
    for (let i = 1; i < toolCards.length; i++) {
      const op = operator[i - 1]
      const value = toolCards[i].is_king ? this.getKingValue(toolCards[i].color) : toolCards[i].value
      
      switch (op) {
        case '+': calculated += value; break
        case '-': calculated -= value; break
        case '*': calculated *= value; break
        case '/': calculated = Math.floor(calculated / value); break
      }
    }

    return calculated === targetCard.value
  }

  private getKingValue(color: string): number {
    // 王牌可以当作任意数字，这里简化处理
    return color === 'red' ? 1 : color === 'blue' ? 2 : 3
  }

  // 🔧 新增：智能推导王牌数值
  private calculateKingValue(expression: string, targetValue: number): number {
    console.log(`[KING_CALC] 分析表达式: ${expression}, 目标: ${targetValue}`)
    
    // 简单的表达式解析 - 支持两个操作数的情况
    const operators = ['+', '-', '*', '/']
    let operator = ''
    let parts: string[] = []
    
    // 找到运算符并分割表达式
    for (const op of operators) {
      if (expression.includes(op)) {
        operator = op
        parts = expression.split(op).map(p => p.trim())
        break
      }
    }
    
    if (parts.length !== 2) {
      console.log(`[KING_CALC] 无法解析表达式，默认返回4`)
      return 4 // 默认值
    }
    
    const [left, right] = parts
    let kingValue = 4 // 默认值
    
    try {
      if (left === 'K') {
        // K 在左侧
        const rightNum = parseFloat(right)
        switch (operator) {
          case '+': kingValue = targetValue - rightNum; break      // K + num = target → K = target - num
          case '-': kingValue = targetValue + rightNum; break      // K - num = target → K = target + num  
          case '*': kingValue = targetValue / rightNum; break      // K * num = target → K = target / num
          case '/': kingValue = targetValue * rightNum; break      // K / num = target → K = target * num
        }
      } else if (right === 'K') {
        // K 在右侧
        const leftNum = parseFloat(left)
        switch (operator) {
          case '+': kingValue = targetValue - leftNum; break       // num + K = target → K = target - num
          case '-': kingValue = leftNum - targetValue; break       // num - K = target → K = num - target
          case '*': kingValue = targetValue / leftNum; break       // num * K = target → K = target / num  
          case '/': kingValue = leftNum / targetValue; break       // num / K = target → K = num / target
        }
      }
      
      // 确保王牌值在有效范围内(2-9)
      kingValue = Math.round(kingValue)
      if (kingValue < 2 || kingValue > 9) {
        console.log(`[KING_CALC] 推导出的王牌值${kingValue}超出范围，使用默认值4`)
        kingValue = 4
      }
      
      console.log(`[KING_CALC] 成功推导: ${left} ${operator} ${right} = ${targetValue} → K = ${kingValue}`)
      
    } catch (error) {
      console.log(`[KING_CALC] 计算错误: ${error.message}，使用默认值4`)
      kingValue = 4
    }
    
    return kingValue
  }

  private calculateScore(gameMode: string, timeUsed: number): number {
    const baseScore = 10
    const timeBonus = Math.max(0, 60 - timeUsed)
    
    switch (gameMode) {
      case 'expert':
        return baseScore * 2 + timeBonus * 2
      case 'classic':
        return baseScore + timeBonus
      default:
        return baseScore
    }
  }

  private async recordRound(roomCode: string, playerId: number, calculation: any, isCorrect: boolean, timeUsed: number): Promise<void> {
    // 这里应该记录到数据库，简化处理
    console.log(`回合记录: 房间${roomCode}, 玩家${playerId}, 正确:${isCorrect}, 用时:${timeUsed}秒`)
  }

  private handleRoundTimeout(roomCode: string): void {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    const currentPlayer = gameState.players.find(p => p.userId === gameState.currentPlayerId)
    if (currentPlayer) {
      console.log(`[TIMEOUT] 玩家 ${currentPlayer.nickname} 超时`)
      
      this.io.to(roomCode).emit('round_timeout', {
        player: currentPlayer.nickname,
        message: '回合超时！'
      })

      // 🔧 修复：超时也算跳过，记录到跳过追踪器
      if (!gameState.roundSkipTracker) {
        gameState.roundSkipTracker = []
      }
      const currentIndex = gameState.players.findIndex(p => p.userId === gameState.currentPlayerId)
      if (currentIndex !== -1 && !gameState.roundSkipTracker.includes(currentIndex)) {
        gameState.roundSkipTracker.push(currentIndex)
        console.log(`[SKIP_TRACK_TIMEOUT] 记录玩家${currentIndex}超时跳过，当前跳过: ${gameState.roundSkipTracker.length}/${gameState.players.length}`)
      }

      // 超时后切换到下一个玩家，而不是直接开始新一轮
      setTimeout(async () => {
        console.log(`[TIMEOUT] 切换到下一个玩家`)
        await this.nextPlayerTurn(roomCode)
      }, 1000)
    }
  }

  private async endGame(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    // 清除房间的超时计时器
    const timer = this.roundTimers.get(roomCode)
    if (timer) {
      clearTimeout(timer)
      this.roundTimers.delete(roomCode)
    }

    // 确定获胜者
    const winner = gameState.players.reduce((prev, current) => 
      prev.currentScore > current.currentScore ? prev : current
    )

    // 更新数据库
    await executeQuery(`
      UPDATE game_rooms SET status = 'finished' WHERE room_code = ?
    `, [roomCode])

    // 更新用户统计
    for (const player of gameState.players) {
      const isWinner = player.userId === winner.userId
      await executeQuery(`
        UPDATE users SET 
          total_games = total_games + 1,
          wins = wins + ?,
          score = score + ?
        WHERE id = ?
      `, [isWinner ? 1 : 0, player.currentScore, player.userId])
    }

    gameState.gameStatus = 'finished'

    // 🪙 guize.md规则8：游戏结束，分配卡玛币奖池
    await this.distributeWinnings(gameState)

    this.io.to(roomCode).emit('game_finished', {
      winner: winner.nickname,
      finalScores: gameState.players.map(p => ({
        nickname: p.nickname,
        score: p.currentScore
      })),
      gameState
    })

    // 清理游戏状态
    setTimeout(() => {
      this.gameStates.delete(roomCode)
    }, 30000) // 30秒后清理
  }

  // 添加虚拟对手
  private async addBotPlayer(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    // 检查房间最大人数限制
    if (gameState.players.length >= 4) {
      console.log('房间已满，无法添加更多虚拟对手')
      return
    }

    const botNames = ['智能小助手', '算术大师', '快算高手', '数学天才']
    // 修复：正确检查已存在的虚拟对手（以🤖开头的昵称）
    const usedNames = gameState.players.filter(p => p.nickname && p.nickname.startsWith('🤖')).map(p => p.nickname)
    const availableNames = botNames.filter(name => !usedNames.includes(`🤖 ${name}`))
    
    if (availableNames.length === 0) {
      console.log('所有虚拟对手都已添加')
      return // 已经有足够的虚拟对手
    }

    const botName = `🤖 ${availableNames[0]}`
    const botId = Date.now() + Math.floor(Math.random() * 1000) // 生成唯一ID

    console.log(`准备添加虚拟对手：${botName}，当前玩家数量：${gameState.players.length}`)

    const botPlayer = {
      userId: botId,
      socketId: `bot_${botId}`, 
      nickname: botName,
      isReady: true, // 虚拟对手总是准备就绪
      score: 0,
      wonCards: [],
      handCards: [],
      connectionStatus: 'connected' as const
    }

    gameState.players.push(botPlayer)
    console.log(`虚拟对手已添加：${botName}，新的玩家数量：${gameState.players.length}`)

    // 更新数据库中的玩家数量
    try {
      await executeQuery(`
        UPDATE game_rooms SET current_players = ? WHERE room_code = ?
      `, [gameState.players.length, roomCode])
    } catch (error) {
      console.error('更新房间玩家数量失败:', error)
    }

    // 通知所有玩家有新的虚拟对手加入
    this.io.to(roomCode).emit('player_joined', {
      player: { userId: botId, nickname: botName },
      gameState
    })

    this.io.to(roomCode).emit('game_state_update', gameState)
  }

  // 支持单人开始的游戏启动
  private async startGameWithBots(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) {
      console.log(`[DEBUG] startGameWithBots: 房间 ${roomCode} 的游戏状态不存在`)
      return
    }

    console.log(`[DEBUG] startGameWithBots: 开始游戏，房间 ${roomCode}，当前玩家数量 ${gameState.players.length}`)

    // 如果只有一个玩家，自动添加虚拟对手到至少2人
    let attempts = 0
    const maxAttempts = 3 // 防止无限循环，最多尝试添加3个虚拟对手
    
    while (gameState.players.length < 2 && attempts < maxAttempts) {
      console.log(`[DEBUG] 尝试添加虚拟对手，尝试次数：${attempts + 1}`)
      const playerCountBefore = gameState.players.length
      
      await this.addBotPlayer(roomCode)
      
      const playerCountAfter = gameState.players.length
      console.log(`[DEBUG] 虚拟对手添加后玩家数量：${playerCountAfter}`)
      
      // 如果玩家数量没有增加，说明无法再添加虚拟对手，跳出循环
      if (playerCountAfter <= playerCountBefore) {
        console.log('[DEBUG] 无法添加更多虚拟对手，停止尝试')
        break
      }
      
      attempts++
    }

    if (gameState.players.length < 2) {
      console.log(`[DEBUG] 警告：玩家数量不足2人 (${gameState.players.length})，但仍然开始游戏`)
    }

    console.log(`[DEBUG] startGameWithBots: 准备调用 startGame，房间 ${roomCode}`)
    // 启动游戏
    await this.startGame(roomCode)
    console.log(`[DEBUG] startGameWithBots: startGame 调用完成，房间 ${roomCode}`)
  }

  // 虚拟对手AI逻辑
  private async handleBotTurn(roomCode: string, botPlayer: any): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState || !gameState.targetsOnTable.length) return

    console.log('[AI] 虚拟对手开始思考...')
    console.log('[AI] 当前玩家数量:', gameState.players.length)
    console.log('[AI] 目标牌数量:', gameState.targetsOnTable.length)

    // 🔧 修正AI逻辑：使用所有玩家手牌 + 桌面工具牌进行计算 (guize.md规则)
    setTimeout(async () => {
      // 收集所有玩家的手牌 - 根据游戏规则，可以使用所有人的工具牌
      const allToolCards = []
      gameState.players.forEach(player => {
        if (player.handCards && player.handCards.length > 0) {
          allToolCards.push(...player.handCards)
        }
      })
      
      // 🔧 新增：同时包含桌面工具牌 (新一轮逻辑)
      if (gameState.toolsOnTable && gameState.toolsOnTable.length > 0) {
        allToolCards.push(...gameState.toolsOnTable)
        console.log('[AI] 包含桌面工具牌:', gameState.toolsOnTable.length, '张')
      }
      
      console.log('[AI] 收集到所有工具牌:', allToolCards.length, '张 (手牌+桌面)')
      
      if (allToolCards.length < 2) {
        console.log('[AI] 工具牌不足，跳过回合')

        // 记录AI跳过到跳过追踪器
        if (!gameState.roundSkipTracker) {
          gameState.roundSkipTracker = []
        }
        const currentIndex = gameState.players.findIndex(p => p.userId === botPlayer.userId)
        if (currentIndex !== -1 && !gameState.roundSkipTracker.includes(currentIndex)) {
          gameState.roundSkipTracker.push(currentIndex)
          console.log(`[SKIP_TRACK_AI] 记录AI玩家${currentIndex}跳过（工具牌不足），当前跳过: ${gameState.roundSkipTracker.length}/${gameState.players.length}`)
        }

        // 检查是否所有玩家都跳过了
        if (gameState.roundSkipTracker.length >= gameState.players.length) {
          if (this.roomAdvancingRound.get(roomCode)) return
          this.roomAdvancingRound.set(roomCode, true)
          try {
            await this.startGuizeNewRound(roomCode)
          } finally {
            this.roomAdvancingRound.delete(roomCode)
          }
          return
        }

        await this.nextPlayerTurn(roomCode)
        return
      }

      // 🔧 智能AI算法：遍历目标牌找到可行组合
      let foundSolution = false
      let bestSolution: any = null
      
      // 对每个目标牌尝试找到计算方案
      for (const targetCard of gameState.targetsOnTable) {
        const targetValue = targetCard.value
        console.log(`[AI] 🎯 尝试计算目标牌: ${targetValue}`)
        
        // 尝试两张牌的组合
        for (let i = 0; i < allToolCards.length && !foundSolution; i++) {
          for (let j = i + 1; j < allToolCards.length && !foundSolution; j++) {
            const card1 = allToolCards[i]
            const card2 = allToolCards[j]
            
            // 获取卡牌值（王牌可以是2-9中的任意值）
            const getCardValues = (card: any) => {
              if (card.is_king) {
                return [2, 3, 4, 5, 6, 7, 8, 9] // 王牌可以是任意值
              } else {
                return [card.value]
              }
            }
            
            const val1Options = getCardValues(card1)
            const val2Options = getCardValues(card2)
            
            // 尝试所有运算符和数值组合
            for (const val1 of val1Options) {
              for (const val2 of val2Options) {
                const operations = [
                  { op: '+', result: val1 + val2, symbol: '+' },
                  { op: '-', result: Math.abs(val1 - val2), symbol: '-' },
                  { op: '×', result: val1 * val2, symbol: '×' },
                  { op: '÷', result: val1 !== 0 && val2 !== 0 && val1 % val2 === 0 ? val1 / val2 : (val2 !== 0 && val2 % val1 === 0 ? val2 / val1 : 0), symbol: '÷' }
                ]
                
                for (const operation of operations) {
                  if (operation.result === targetValue && operation.result > 0) {
                    foundSolution = true
                    bestSolution = {
                      cards: [card1, card2],
                      values: [val1, val2],
                      operation: operation.symbol,
                      result: operation.result,
                      targetCard: targetCard
                    }
                    console.log(`[AI] 🎉 找到解决方案: ${val1} ${operation.symbol} ${val2} = ${operation.result}`)
                    break
                  }
                }
              }
            }
          }
        }
        
        if (foundSolution) break
      }
      
      if (bestSolution) {
        const { cards, values, operation, result, targetCard } = bestSolution
        
        // 虚拟对手找到了匹配的组合
        const targetCardScore = targetCard.value  // 🔧 使用目标牌的实际数值
        
        console.log(`[AI] 🎯 AI成功计算: ${values[0]} ${operation} ${values[1]} = ${result}`)
        console.log(`[AI] 🏆 获得目标牌 ${targetCard.value}，得分: ${targetCardScore}`)
        
        this.io.to(roomCode).emit('answer_result', {
          player: botPlayer.nickname,
          isCorrect: true,
          score: targetCardScore,  // 🔧 修复：使用目标牌数值
          timeUsed: Math.floor(Math.random() * 5) + 2, // 2-6秒
          calculation: cards,      // 🔧 使用找到的最佳卡牌组合
          targetCard: targetCard,  // 🔧 添加目标牌信息
          operation: operation,    // 🔧 添加运算符信息
          values: values          // 🔧 添加计算值信息
        })
        
        // 🂯 按照guize.md规则5.2：AI成功计算后更新得分和弃牌堆
        
        // 更新AI玩家的得分和获得的卡牌
        const botPlayerIndex = gameState.players.findIndex(p => p.userId === botPlayer.userId)
        if (botPlayerIndex !== -1) {
          gameState.players[botPlayerIndex].score = (gameState.players[botPlayerIndex].score || 0) + targetCard.value
          if (!gameState.players[botPlayerIndex].wonCards) {
            gameState.players[botPlayerIndex].wonCards = []
          }
          gameState.players[botPlayerIndex].wonCards.push(targetCard)
          console.log(`[AI_规则5.2] AI ${botPlayer.nickname} 获得目标牌 ${targetCard.value}，总得分: ${gameState.players[botPlayerIndex].score}`)
        }
        
        // 初始化弃牌堆
        if (!gameState.discardPile) gameState.discardPile = []
        
        // 将使用过的工具牌放入弃牌堆
        cards.forEach(usedCard => {
          // 从玩家手牌中移除
          gameState.players.forEach(player => {
            if (player.handCards) {
              const originalLength = player.handCards.length
              player.handCards = player.handCards.filter(c => c.id !== usedCard.id)
              if (player.handCards.length < originalLength) {
                console.log(`[AI_规则5.2] 从 ${player.nickname} 手牌移除工具牌 ${usedCard.value}`)
              }
            }
          })
          
          // 检查是否已在桌面上
          const alreadyOnTable = gameState.toolsOnTable?.some(c => c.id === usedCard.id)
          
          if (!alreadyOnTable) {
            // 如果不在桌面上，则放到桌面上（根据规则5.2）
            if (!gameState.toolsOnTable) {
              gameState.toolsOnTable = []
            }
            gameState.toolsOnTable.push(usedCard)
            console.log(`[AI_规则5.2] 将使用的工具牌 ${usedCard.value} 放置在桌面中央`)
          } else {
            // 修复：如果工具牌已在桌面上，使用后应该从桌面移除（工具牌只能使用一次）
            gameState.toolsOnTable = gameState.toolsOnTable?.filter(c => c.id !== usedCard.id) || []
            console.log(`[AI_规则5.2] 工具牌 ${usedCard.value} 已使用，从桌面移除`)
          }
        })
        
        console.log(`[AI_规则5.2] 桌面工具牌现有: ${gameState.toolsOnTable?.length || 0}张`)
        
        // 🔧 新增：成功计算后重置跳过追踪器
        gameState.roundSkipTracker = []
        
        gameState.targetsOnTable = gameState.targetsOnTable.filter(c => c.id !== targetCard.id)
        
        // 🔧 根据guize.md规则：补充目标牌维持4张
        console.log(`[AI_TARGET_REPLENISH] AI获得目标牌后，当前桌面目标牌数量: ${gameState.targetsOnTable.length}`)
        if (gameState.targetsOnTable.length < 4) {
          try {
            const newTargetCards = await executeQuery<TargetCard[]>(`
              SELECT * FROM target_cards 
              WHERE id NOT IN (${Array.from(gameState.usedTargetIds || new Set()).concat(gameState.targetsOnTable.map(c => c.id)).join(',') || '0'})
              ORDER BY RAND() LIMIT 1
            `)
            
            if (newTargetCards.length > 0) {
              gameState.targetsOnTable.push(newTargetCards[0])
              console.log(`[AI_TARGET_REPLENISH] AI后补充新目标牌: ${newTargetCards[0].value}, 现在共${gameState.targetsOnTable.length}张`)
            } else {
              console.log(`[AI_TARGET_REPLENISH] 牌堆已空，无法补充目标牌`)
            }
          } catch (error) {
            console.log(`[AI_TARGET_REPLENISH] AI补充目标牌失败:`, error)
          }
        }
        
        const playerIndex = gameState.players.findIndex(p => p.userId === botPlayer.userId)
        if (playerIndex !== -1) {
          gameState.players[playerIndex].score += targetCardScore  // 🔧 修复：使用目标牌数值
          gameState.players[playerIndex].wonCards.push(targetCard)
        }
        
        this.io.to(roomCode).emit('game_state_update', gameState)
        
        // 继续下一轮或结束游戏
        if (gameState.targetsOnTable.length === 0) {
          await this.endGame(roomCode)
        } else {
          await this.nextPlayerTurn(roomCode)
        }
      } else {
        // 虚拟对手没找到匹配的组合，跳过回合
        console.log('[AI] 🤷 未找到可行的计算组合，跳过回合')

        // 🔧 修复：AI跳过时也记录到跳过追踪器
        if (!gameState.roundSkipTracker) {
          gameState.roundSkipTracker = []
        }
        const currentIndex = gameState.players.findIndex(p => p.userId === botPlayer.userId)
        if (currentIndex !== -1 && !gameState.roundSkipTracker.includes(currentIndex)) {
          gameState.roundSkipTracker.push(currentIndex)
          console.log(`[SKIP_TRACK_AI] 记录AI玩家${currentIndex}跳过（未找到组合），当前跳过: ${gameState.roundSkipTracker.length}/${gameState.players.length}`)
        }

        // 检查是否所有玩家都跳过了
        if (gameState.roundSkipTracker.length >= gameState.players.length) {
          if (this.roomAdvancingRound.get(roomCode)) return
          this.roomAdvancingRound.set(roomCode, true)
          try {
            await this.startGuizeNewRound(roomCode)
          } finally {
            this.roomAdvancingRound.delete(roomCode)
          }
          return
        }

        await this.nextPlayerTurn(roomCode)
      }
    }, Math.floor(Math.random() * 3000) + 2000) // 2-5秒思考时间
  }

  // 辅助方法：数组随机排序
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled
  }

  // 下一个玩家回合
  private async nextPlayerTurn(roomCode: string): Promise<void> {
    console.log(`[TURN] nextPlayerTurn called for room: ${roomCode}`)
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) {
      console.log(`[TURN] No game state found for room: ${roomCode}`)
      return
    }

    // 🔧 修复：只检查是否所有玩家都跳过了回合，不在这里添加跳过记录
    if (!gameState.roundSkipTracker) {
      gameState.roundSkipTracker = []
    }

    // 检查是否所有玩家都跳过了回合
    if (gameState.roundSkipTracker.length >= gameState.players.length) {
      console.log(`[NEW_ROUND] 所有玩家都跳过回合，开始新一轮 (guize.md 规则 5.3)`)
      if (this.roomAdvancingRound.get(roomCode)) return
      this.roomAdvancingRound.set(roomCode, true)
      try {
        await this.startGuizeNewRound(roomCode)
      } finally {
        this.roomAdvancingRound.delete(roomCode)
      }
      return
    }

    // 找到下一个玩家
    let currentIndex = gameState.players.findIndex(p => p.userId === gameState.currentPlayerId)
    if (currentIndex === -1) {
      const markedIndex = gameState.players.findIndex(p => (p as any).isCurrentPlayer)
      currentIndex = markedIndex !== -1 ? markedIndex : 0
      console.log(`[TURN] currentPlayerId未匹配，使用标记/默认索引: ${currentIndex}`)
    }
    console.log(`[TURN] Current player index: ${currentIndex}, ID: ${gameState.currentPlayerId}`)
    const nextIndex = (currentIndex + 1) % gameState.players.length
    const nextPlayer = gameState.players[nextIndex]
    console.log(`[TURN] Next player: ${nextPlayer.nickname}, socketId: ${nextPlayer.socketId}`)
    
    gameState.currentPlayerId = nextPlayer.userId
    gameState.roundStartTime = Date.now()
    
    this.io.to(roomCode).emit('game_state_update', gameState)
    
    // 如果下一个是虚拟对手，触发AI逻辑
    if (nextPlayer.socketId.startsWith('bot_')) {
      console.log(`[TURN] Triggering AI for bot: ${nextPlayer.nickname}`)
      await this.handleBotTurn(roomCode, nextPlayer)
    } else {
      console.log(`[TURN] Next player is human: ${nextPlayer.nickname}`)
    }
  }

  // 结束游戏
  private async endGame(roomCode: string): Promise<void> {
    const gameState = this.gameStates.get(roomCode)
    if (!gameState) return

    // 清除房间的超时计时器
    const timer = this.roundTimers.get(roomCode)
    if (timer) {
      clearTimeout(timer)
      this.roundTimers.delete(roomCode)
    }

    // 找到获胜者
    const winner = gameState.players.reduce((prev, current) =>
      (prev.score > current.score) ? prev : current
    )

    // 🪙 guize.md规则8：游戏结束，分配卡玛币奖池
    await this.distributeWinnings(gameState)

    this.io.to(roomCode).emit('game_finished', {
      winner: winner.nickname,
      finalScores: gameState.players.map(p => ({ nickname: p.nickname, score: p.score })),
      gameState
    })

    // 更新房间状态
    await executeQuery(`
      UPDATE game_rooms SET status = 'finished' WHERE room_code = ?
    `, [roomCode])
  }

  private async handlePlayerLeave(socketId: string, isVoluntary: boolean = false): Promise<void> {
    const roomCode = this.playerRooms.get(socketId)
    if (!roomCode) return

    const gameState = this.gameStates.get(roomCode)
    if (gameState) {
      // 🔧 关键修复：只有主动离开时才真正删除玩家
      if (isVoluntary) {
        console.log(`🚪 玩家主动离开房间: ${roomCode}`)
        gameState.players = gameState.players.filter(p => p.socketId !== socketId)
        
        // 如果房间空了，删除游戏状态
        if (gameState.players.length === 0) {
          console.log(`🏁 房间 ${roomCode} 已空，删除游戏状态`)
          this.gameStates.delete(roomCode)
          await executeQuery(`
            UPDATE game_rooms SET status = 'finished' WHERE room_code = ?
          `, [roomCode])
        } else {
          // 通知其他玩家
          this.io.to(roomCode).emit('player_left', {
            gameState,
            message: '有玩家离开了游戏'
          })
        }
        
        // 清理映射
        this.playerRooms.delete(socketId)
        
        // 清理用户映射
        for (const [userId, mappedSocketId] of this.userToSocket.entries()) {
          if (mappedSocketId === socketId) {
            this.userToSocket.delete(userId)
            break
          }
        }
      } else {
        // 🔄 断线情况：只标记为断开，不删除玩家数据
        console.log(`🔄 玩家断线但数据已保留，房间: ${roomCode}`)
      }
    }
  }

  public getServer() {
    return this.io
  }
  
  // 🎯 规则4.3：决定起始玩家的逻辑实现
  private determineStartingPlayer(gameState: GameState): GamePlayer | null {
    if (!gameState.players || gameState.players.length === 0) return null
    
    console.log(`[规则4.3] 开始决定起始玩家，参与玩家:`)
    gameState.players.forEach(player => {
      const card = player.handCards?.[0]
      if (card) {
        console.log(`  ${player.nickname}: ${card.is_king ? '王牌' : card.value} ${card.color} (优先级: ${this.getCardPriority(card)})`)
      }
    })
    
    let bestPlayer = gameState.players[0]
    let bestValue = this.getCardPriority(bestPlayer.handCards?.[0])
    
    for (let i = 1; i < gameState.players.length; i++) {
      const currentPlayer = gameState.players[i]
      const currentValue = this.getCardPriority(currentPlayer.handCards?.[0])
      
      if (currentValue > bestValue) {
        bestPlayer = currentPlayer
        bestValue = currentValue
      }
    }
    
    return bestPlayer
  }
  
  // 计算卡牌优先级（王牌最高，然后按数字+花色）
  private getCardPriority(card: ToolCard | undefined): number {
    if (!card) return 0
    
    // 王牌优先级最高
    if (card.is_king) {
      const colorPriority: Record<string, number> = { 'red': 3, 'blue': 2, 'black': 1 }
      return 100 + colorPriority[card.color] // 王牌基础值100 + 花色优先级
    }
    
    // 普通牌：数字 * 10 + 花色优先级
    const colorPriority: Record<string, number> = { 'red': 3, 'blue': 2, 'black': 1 }
    return card.value * 10 + colorPriority[card.color]
  }

  // 🪙 guize.md规则8：卡玛币管理方法

  // 获取用户卡玛币余额
  private async getKamaBalance(userId: number): Promise<number> {
    try {
      const result = await executeQuery<{kama_coins: number}[]>(`
        SELECT kama_coins FROM users WHERE id = ?
      `, [userId])
      
      if (result.length > 0) {
        return result[0].kama_coins
      }
      
      // 用户不存在，创建用户
      await executeQuery(`
        INSERT INTO users (id, username, kama_coins) VALUES (?, ?, 100)
      `, [userId, `user_${userId}`])
      
      return 100 // 新用户默认100卡玛币
    } catch (error) {
      console.error('获取卡玛币余额失败:', error)
      return 0
    }
  }

  // 更新用户卡玛币余额并记录交易
  private async updateKamaBalance(
    userId: number, 
    amount: number, 
    transactionType: 'entry_fee' | 'prize_win' | 'refund',
    gameId?: number,
    description?: string
  ): Promise<boolean> {
    try {
      // 获取当前余额
      const currentBalance = await this.getKamaBalance(userId)
      
      if (amount < 0 && currentBalance < Math.abs(amount)) {
        console.error(`用户${userId}卡玛币余额不足: ${currentBalance} < ${Math.abs(amount)}`)
        return false
      }
      
      const newBalance = currentBalance + amount
      
      // 更新用户余额
      await executeQuery(`
        UPDATE users SET kama_coins = ? WHERE id = ?
      `, [newBalance, userId])
      
      // 记录交易
      await executeQuery(`
        INSERT INTO kama_coin_transactions 
        (user_id, game_id, transaction_type, amount, balance_before, balance_after, description)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [userId, gameId || null, transactionType, amount, currentBalance, newBalance, description || ''])
      
      console.log(`[KAMA_COIN] 用户${userId} ${transactionType}: ${amount} (${currentBalance} -> ${newBalance})`)
      return true
    } catch (error) {
      console.error('更新卡玛币余额失败:', error)
      return false
    }
  }

  // 收取游戏入场费
  private async collectEntryFees(roomCode: string, gameState: GameState): Promise<{success: boolean; error?: string; prizePool?: number}> {
    try {
      const realPlayers = gameState.players.filter(p => !p.nickname.includes('AI') && !p.nickname.includes('🤖'))
      let totalFees = 0
      const gameId = Date.now() // 临时游戏ID
      
      console.log(`[KAMA_COIN] 开始收取${realPlayers.length}名真实玩家的入场费`)
      
      // 检查所有玩家的余额
      for (const player of realPlayers) {
        const balance = await this.getKamaBalance(player.userId)
        if (balance < 1) {
          return {
            success: false,
            error: `玩家 ${player.nickname} 卡玛币余额不足 (${balance} < 1)`
          }
        }
      }
      
      // 收取所有玩家的入场费
      for (const player of realPlayers) {
        const success = await this.updateKamaBalance(
          player.userId,
          -1,
          'entry_fee',
          gameId,
          `游戏房间 ${roomCode} 入场费`
        )
        
        if (!success) {
          return {
            success: false,
            error: `收取玩家 ${player.nickname} 入场费失败`
          }
        }
        
        totalFees += 1
      }
      
      // 存储奖池信息到游戏状态
      gameState.prizePool = totalFees
      gameState.gameId = gameId
      
      return {
        success: true,
        prizePool: totalFees
      }
    } catch (error) {
      console.error('收取入场费失败:', error)
      return {
        success: false,
        error: '收取入场费时发生错误'
      }
    }
  }

  // 分配奖池 - 根据guize.md规则8
  private async distributeWinnings(gameState: GameState): Promise<void> {
    try {
      const realPlayers = gameState.players.filter(p => !p.nickname.includes('AI') && !p.nickname.includes('🤖'))
      const prizePool = gameState.prizePool || realPlayers.length
      const gameId = gameState.gameId || Date.now()
      
      console.log(`[KAMA_COIN] 开始分配奖池: ${prizePool} 卡玛币`)
      
      // 计算每个玩家的目标牌总分
      const playerScores = realPlayers.map(player => {
        const targetSum = player.wonCards?.reduce((sum, card) => sum + card.value, 0) || 0
        return {
          player,
          targetSum,
          nickname: player.nickname
        }
      }).sort((a, b) => b.targetSum - a.targetSum) // 按分数降序排列
      
      console.log(`[KAMA_COIN] 玩家得分排序:`)
      playerScores.forEach((ps, index) => {
        console.log(`  ${index + 1}. ${ps.nickname}: ${ps.targetSum}分`)
      })
      
      // 找出最高分
      const highestScore = playerScores[0]?.targetSum || 0
      const winners = playerScores.filter(ps => ps.targetSum === highestScore)
      
      console.log(`[KAMA_COIN] 最高分: ${highestScore}, 获胜者数量: ${winners.length}`)
      
      // 根据guize.md规则分配奖池
      if (winners.length === 1) {
        // 单独第一：拿走所有卡玛币
        const winner = winners[0]
        await this.updateKamaBalance(
          winner.player.userId,
          prizePool,
          'prize_win',
          gameId,
          `单独第一，获得全部奖池 ${prizePool} 卡玛币`
        )
        console.log(`[KAMA_COIN] ${winner.nickname} 单独第一，获得全部奖池 ${prizePool} 卡玛币`)
        
      } else if (winners.length === 2) {
        // 2人并列第一：每人拿2枚卡玛币
        for (const winner of winners) {
          await this.updateKamaBalance(
            winner.player.userId,
            2,
            'prize_win',
            gameId,
            `并列第一(2人)，每人获得 2 卡玛币`
          )
          console.log(`[KAMA_COIN] ${winner.nickname} 并列第一(2人)，获得 2 卡玛币`)
        }
        
      } else if (winners.length >= 3) {
        // 3人或以上并列第一：平局，每人拿回入场费1枚卡玛币
        for (const player of realPlayers) {
          await this.updateKamaBalance(
            player.userId,
            1,
            'refund',
            gameId,
            `平局(${winners.length}人并列)，退还入场费`
          )
          console.log(`[KAMA_COIN] ${player.nickname} 平局，退还入场费 1 卡玛币`)
        }
      }
      
    } catch (error) {
      console.error('分配奖池失败:', error)
    }
  }
}










