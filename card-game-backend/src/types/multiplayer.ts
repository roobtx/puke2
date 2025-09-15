// 多人游戏相关类型定义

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
  targetCard: TargetCard | null
  gameStatus: 'waiting' | 'playing' | 'finished'
  roundStartTime: number | null
  timeLimit: number
  currentPlayerId?: number
  toolsOnTable: ToolCard[]
  targetsOnTable: TargetCard[]
  // 🎯 guize.md游戏结束条件支持：追踪已使用的卡牌ID
  usedTargetIds?: Set<number>  // 已使用的目标牌ID集合
  dealtToolIds?: Set<number>   // 本局已发出的工具牌ID集合（不回库）
  roundSkipTracker?: number[]  // 当前轮跳过的玩家索引
  // 🎯 guize.md规则5.2支持：弃牌堆系统
  discardPile?: ToolCard[]     // 弃牌堆 - 存放使用过的工具牌
  // 新增字段：等级房间系统
  gradeId?: string             // 房间等级ID
  entryFee?: number            // 入场费
  // 🪙 guize.md规则8：卡玛币系统
  prizePool?: number           // 奖池金额
  gameId?: number              // 游戏ID（用于交易记录）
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
    gradeId?: string
    entryFee?: number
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

  // 🎯 guize.md规则游戏结束事件
  game_over: (data: {
    message: string
    reason: 'guize_rule_complete' | 'all_targets_taken'
    finalScores: Array<{ nickname: string; score: number; wonCards: number }>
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

// 服务器间通信事件
export interface InterServerEvents {
  ping: () => void
}

// Socket数据
export interface SocketData {
  userId?: number
  nickname?: string
  roomCode?: string
}

// 游戏记录
export interface GameRecord {
  id: number
  room_id: number
  winner_id: number | null
  game_mode: 'beginner' | 'classic' | 'expert'
  total_rounds: number
  duration_seconds: number
  game_data: any
  started_at: string
  finished_at: string | null
}

// 回合记录
export interface RoundRecord {
  id: number
  game_id: number
  round_number: number
  player_id: number
  tool_cards: ToolCard[]
  target_card_id: number
  calculation: CalculationStep[]
  is_correct: boolean
  time_used: number
  created_at: string
}

// 用户统计
export interface UserStats {
  userId: number
  totalGames: number
  wins: number
  winRate: number
  totalScore: number
  averageScore: number
  bestTime: number
  favoriteMode: string
}
