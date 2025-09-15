// 卡牌类型定义
export type CardColor = 'red' | 'blue' | 'black'
export type GameMode = 'beginner' | 'classic' | 'expert'
export type RoomStatus = 'waiting' | 'playing' | 'finished'

// 工具牌接口
export interface ToolCard {
  id: number
  value: number // 王牌为0，普通牌为2-9
  color: CardColor
  is_king: boolean
  image_path: string
  created_at: string
}

// 目标牌接口
export interface TargetCard {
  id: number
  value: number
  image_path: string
  created_at: string
}

// 用户接口
export interface User {
  id: number
  username: string
  nickname?: string
  total_games: number
  wins: number
  score: number
  level: number
  created_at: string
  updated_at: string
}

// 游戏房间接口
export interface GameRoom {
  id: number
  room_code: string
  game_mode: GameMode
  max_players: number
  current_players: number
  status: RoomStatus
  creator_id?: number
  created_at: string
  updated_at: string
}

// 计算过程接口
export interface Calculation {
  expression: string // 数学表达式，如 "2 × 3"
  result: number // 计算结果
  used_cards: number[] // 使用的卡牌ID数组
  steps?: string[] // 计算步骤
}

// API 响应接口
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

// 排行榜项目接口
export interface LeaderboardEntry {
  rank: number
  user: User
  wins: number
  total_games: number
  win_rate: number
  score: number
}

// 表达式求值结果
export interface ExpressionResult {
  isValid: boolean
  result?: number
  error?: string
  usedNumbers: number[]
}

// 游戏状态接口
export interface GameState {
  toolCards: ToolCard[]
  targetCards: TargetCard[]
  selectedCards: ToolCard[]
  currentExpression: string
  currentResult: number
  wonCards: TargetCard[]
  gameMode: GameMode
  isGameActive: boolean
  timeRemaining?: number
}

// 玩家状态接口
export interface GamePlayer {
  userId: number
  nickname: string
  isReady: boolean
  score: number
  wonCards: TargetCard[]
  isCurrentTurn?: boolean
  connectionStatus: 'connected' | 'disconnected'
}

// 多人游戏状态接口
export interface MultiplayerGameState {
  gameStatus: 'waiting' | 'playing' | 'finished'
  currentRound: number
  maxRounds: number
  toolsOnTable: ToolCard[]
  targetsOnTable: TargetCard[]
  players: GamePlayer[]
  currentPlayerId?: number
  roundStartTime?: number
  gameMode: GameMode
  winner?: GamePlayer
}

// 创建用户请求
export interface CreateUserRequest {
  username: string
  nickname?: string
}

// 游戏记录保存请求
export interface SaveGameRecordRequest {
  room_id?: number
  winner_id?: number
  game_mode: GameMode
  total_rounds: number
  duration_seconds: number
  game_data?: any
  players_data?: Array<{
    user_id: number
    score_increment: number
    is_winner: boolean
  }>
}