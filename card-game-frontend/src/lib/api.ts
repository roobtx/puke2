import axios from 'axios'
import { 
  ApiResponse, 
  ToolCard, 
  TargetCard, 
  User, 
  LeaderboardEntry,
  CreateUserRequest,
  SaveGameRecordRequest
} from '@/types/game'

// API 基础配置
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// API 错误处理
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error)
    
    if (error.code === 'ECONNREFUSED') {
      throw new Error('无法连接到后端服务，请确保后端服务已启动')
    }
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error)
    }
    
    throw new Error(error.message || '网络请求失败')
  }
)

// 数据库初始化
export async function initDatabase(): Promise<ApiResponse> {
  const response = await api.post('/api/init-db')
  return response.data
}

// 获取卡牌数据
export async function getCards(type?: 'tool' | 'target'): Promise<ApiResponse<{
  tool_cards: ToolCard[]
  target_cards: TargetCard[]
  counts: {
    tool_cards: number
    target_cards: number
    total: number
  }
}>> {
  const response = await api.get('/api/cards', {
    params: type ? { type } : {}
  })
  return response.data
}

// 随机获取卡牌
export async function getRandomCards(toolCount = 4, targetCount = 4): Promise<ApiResponse<{
  tool_cards: ToolCard[]
  target_cards: TargetCard[]
}>> {
  const response = await api.post('/api/cards', {
    tool_count: toolCount,
    target_count: targetCount
  })
  return response.data
}

// 创建或获取用户
export async function createUser(userData: CreateUserRequest): Promise<ApiResponse<User>> {
  const response = await api.post('/api/users', userData)
  return response.data
}

// 获取用户信息
export async function getUser(username?: string, id?: string): Promise<ApiResponse<User>> {
  const response = await api.get('/api/users', {
    params: { username, id }
  })
  return response.data
}

// 更新用户统计信息
export async function updateUserStats(
  userId: number,
  totalGamesIncrement = 0,
  winsIncrement = 0,
  scoreIncrement = 0
): Promise<ApiResponse<User>> {
  const response = await api.put('/api/users', {
    user_id: userId,
    total_games_increment: totalGamesIncrement,
    wins_increment: winsIncrement,
    score_increment: scoreIncrement
  })
  return response.data
}

// 获取排行榜
export async function getLeaderboard(
  limit = 10,
  sortBy: 'score' | 'wins' | 'win_rate' = 'score'
): Promise<ApiResponse<{
  leaderboard: LeaderboardEntry[]
  sort_by: string
  total_entries: number
}>> {
  const response = await api.get('/api/leaderboard', {
    params: { limit, sort: sortBy }
  })
  return response.data
}

// 获取用户排名
export async function getUserRank(userId: number): Promise<ApiResponse<{
  score_rank: number
  wins_rank: number
  win_rate_rank: number
  total_users: number
}>> {
  const response = await api.post('/api/leaderboard', {
    user_id: userId
  })
  return response.data
}

// 保存游戏记录
export async function saveGameRecord(gameData: SaveGameRecordRequest): Promise<ApiResponse<{
  game_record: any
  game_id: number
}>> {
  const response = await api.post('/api/game/records', gameData)
  return response.data
}

// 获取游戏记录
export async function getGameRecords(
  params: {
    game_id?: string
    user_id?: string
    limit?: number
    game_mode?: string
  } = {}
): Promise<ApiResponse<{
  records: any[]
  total: number
}>> {
  const response = await api.get('/api/game/records', { params })
  return response.data
}

// 健康检查
export async function healthCheck(): Promise<boolean> {
  try {
    console.log('进行健康检查到:', API_BASE_URL + '/api/init-db')
    const response = await api.get('/api/init-db')
    console.log('健康检查响应状态:', response.status)
    console.log('健康检查响应数据:', response.data)
    return response.status === 200
  } catch (error) {
    console.error('健康检查失败:', error)
    if (error instanceof Error) {
      console.error('错误消息:', error.message)
      if ('code' in error) {
        console.error('错误代码:', error.code)
      }
    }
    return false
  }
}

// 获取游戏设置配置
export async function getGameSettings(roomLevel?: string): Promise<ApiResponse<any>> {
  try {
    const params = roomLevel ? { room_level: roomLevel } : {}
    const response = await api.get('/api/settings', { params })
    return response.data
  } catch (error) {
    console.error('获取游戏设置失败:', error)
    throw error
  }
}

export default api
