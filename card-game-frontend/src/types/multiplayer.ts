// 前端多人游戏相关类型定义

export interface GameRoom {
  id: number
  room_code: string
  game_mode: 'beginner' | 'classic' | 'expert'
  max_players: number
  current_players: number
  status: 'waiting' | 'playing' | 'finished'
  creator_id: number
  grade_id?: string
  entry_fee?: number
  created_at: string
  updated_at: string
}

export interface RoomPlayer {
  id: number
  room_id: number
  user_id: number
  player_order: number
  is_ready: boolean
  current_score: number
  joined_at: string
}

export interface GamePlayer {
  userId: number
  socketId: string
  nickname: string
  isReady: boolean
  score: number
  wonCards: TargetCard[]
  handCards?: ToolCard[] // 玩家手牌
  connectionStatus: 'connected' | 'disconnected'
}

export interface GameState {
  roomCode: string
  gameMode: 'beginner' | 'classic' | 'expert'
  players: GamePlayer[]
  currentRound: number
  maxRounds: number
  toolsOnTable: ToolCard[]
  targetsOnTable: TargetCard[]
  currentPlayerId?: number
  gameStatus: 'waiting' | 'playing' | 'finished'
  roundStartTime: number | null
  winner?: GamePlayer
  gradeId?: string
  entryFee?: number
}

export interface ToolCard {
  id: number
  value: number
  color: 'red' | 'blue' | 'black'
  is_king: boolean
  image_path: string
}

export interface TargetCard {
  id: number
  value: number
  image_path: string
}

export interface CalculationStep {
  toolCard: ToolCard
  operator?: '+' | '-' | '*' | '/'
  result?: number
}

export interface RoundAnswer {
  toolCards: ToolCard[]
  operators: ('+' | '-' | '*' | '/')[]
  calculation: CalculationStep[]
  result: number
  timeUsed: number
}

export interface RoundResult {
  player: string
  isCorrect: boolean
  score: number
  timeUsed: number
  calculation: CalculationStep[]
}

// WebSocket消息类型
export interface WebSocketMessage {
  type: string
  data: any
  timestamp: number
}

// 客户端发送到服务器的事件
export interface ClientToServerEvents {
  // 房间管理
  create_room: (data: {
    gameMode: 'beginner' | 'classic' | 'expert'
    userId: number
    nickname: string
  }, callback: (response: { success: boolean; room?: GameRoom; roomCode?: string; error?: string }) => void) => void

  join_room: (data: {
    roomCode: string
    userId: number
    nickname: string
  }, callback: (response: { success: boolean; room?: GameRoom; gameState?: GameState; error?: string }) => void) => void

  leave_room: (callback: (response: { success: boolean; error?: string }) => void) => void

  // 游戏控制
  player_ready: (data: {
    userId: number
  }, callback: (response: { success: boolean; error?: string }) => void) => void

  start_game: (callback: (response: { success: boolean; error?: string }) => void) => void

  // 虚拟对手
  add_bot_player: (callback: (response: { success: boolean; error?: string }) => void) => void

  // 游戏玩法
  submit_answer: (data: RoundAnswer, callback: (response: { success: boolean; result?: any; error?: string }) => void) => void

  // 聊天
  send_message: (data: {
    message: string
    userId: number
    nickname: string
  }) => void
}

// 服务器发送到客户端的事件
export interface ServerToClientEvents {
  // 房间事件
  player_joined: (data: {
    player: { userId: number; nickname: string }
    gameState: GameState
  }) => void

  player_left: (data: {
    gameState: GameState
    message: string
  }) => void

  // 游戏状态更新
  game_state_update: (gameState: GameState) => void

  cards_dealt: (data: {
    gameState: GameState
    message: string
  }) => void

  // 回合事件
  new_round_started: (data: {
    round: number
    targetCard: TargetCard
    gameState: GameState
    timeLimit: number
  }) => void

  answer_result: (result: RoundResult) => void

  round_timeout: (data: {
    player: string
    message: string
  }) => void

  // 游戏结束
  game_finished: (data: {
    winner: string
    finalScores: Array<{ nickname: string; score: number }>
    gameState: GameState
  }) => void

  // 聊天
  message_received: (data: {
    message: string
    userId: number
    nickname: string
    timestamp: number
  }) => void

  // 错误处理
  error: (data: {
    message: string
    code?: string
  }) => void
}

// 游戏房间状态
export type RoomStatus = 'waiting' | 'playing' | 'finished'
export type GameMode = 'beginner' | 'classic' | 'expert'

// UI相关类型
export interface MultiplayerGameUIState {
  showChat: boolean
  showPlayerList: boolean
  showGameRules: boolean
  selectedCards: ToolCard[]
  currentCalculation: string
  timeRemaining: number
  isSubmitting: boolean
}

// 聊天消息
export interface ChatMessage {
  id: string
  userId: number
  nickname: string
  message: string
  timestamp: number
  type: 'user' | 'system'
}

// 游戏统计
export interface GameStats {
  totalGames: number
  wins: number
  winRate: number
  averageScore: number
  bestScore: number
  favoriteMode: GameMode
}