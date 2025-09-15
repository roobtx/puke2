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

// 房间玩家接口
export interface RoomPlayer {
  id: number
  room_id: number
  user_id: number
  player_order?: number
  is_ready: boolean
  current_score: number
  joined_at: string
  user?: User // 关联的用户信息
}

// 游戏记录接口
export interface GameRecord {
  id: number
  room_id: number
  winner_id?: number
  game_mode: GameMode
  total_rounds: number
  duration_seconds: number
  game_data?: any
  started_at: string
  finished_at?: string
}

// 回合记录接口
export interface RoundRecord {
  id: number
  game_id: number
  round_number: number
  player_id: number
  tool_cards: ToolCard[]
  target_card_id?: number
  calculation: Calculation
  is_correct: boolean
  time_used?: number
  created_at: string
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

// 创建房间请求接口
export interface CreateRoomRequest {
  game_mode: GameMode
  max_players?: number
  username: string
}

// 加入房间请求接口
export interface JoinRoomRequest {
  room_code: string
  username: string
}

// 游戏动作接口
export interface GameAction {
  type: 'calculate' | 'pass' | 'ready' | 'leave'
  player_id: number
  data?: any
}

// 计算动作数据
export interface CalculateActionData {
  tool_card_ids: number[]
  target_card_id: number
  expression: string
  result: number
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