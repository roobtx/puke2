'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { toast, Toaster } from 'react-hot-toast'
import { useGameSocket } from '@/hooks/useGameSocket'
import { Coins, Diamond, Settings, MessageSquare, Trophy, Users, Play, MoreHorizontal, Store, BookOpen, Activity } from 'lucide-react'

interface RoomGrade {
  id: string
  name: string
  description: string
  minLevel: number
  maxLevel: number
  entryFee: number
  bgGradient: string
  borderColor: string
}

const roomGrades: RoomGrade[] = [
  {
    id: 'lobby',
    name: '大厅房间',
    description: '休闲娱乐',
    minLevel: 0,
    maxLevel: 100,
    entryFee: 0,
    bgGradient: 'from-blue-500 to-blue-700',
    borderColor: 'border-blue-300'
  },
  {
    id: 'grade1',
    name: '一年级',
    description: '新手入门',
    minLevel: 1,
    maxLevel: 10,
    entryFee: 100,
    bgGradient: 'from-green-500 to-green-700',
    borderColor: 'border-green-300'
  },
  {
    id: 'grade2',
    name: '二年级',
    description: '初级挑战',
    minLevel: 11,
    maxLevel: 20,
    entryFee: 500,
    bgGradient: 'from-yellow-500 to-yellow-700',
    borderColor: 'border-yellow-300'
  },
  {
    id: 'grade3',
    name: '三年级',
    description: '中级对决',
    minLevel: 21,
    maxLevel: 30,
    entryFee: 1000,
    bgGradient: 'from-orange-500 to-orange-700',
    borderColor: 'border-orange-300'
  },
  {
    id: 'grade4',
    name: '四年级',
    description: '高级赛场',
    minLevel: 31,
    maxLevel: 40,
    entryFee: 5000,
    bgGradient: 'from-red-500 to-red-700',
    borderColor: 'border-red-300'
  },
  {
    id: 'grade5',
    name: '五年级',
    description: '大师竞技',
    minLevel: 41,
    maxLevel: 100,
    entryFee: 10000,
    bgGradient: 'from-purple-500 to-purple-700',
    borderColor: 'border-purple-300'
  }
]

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

export default function MultiplayerLobbyPage() {
  const router = useRouter()
  const [selectedGrade, setSelectedGrade] = useState<RoomGrade | null>(null)
  const [showRoomModal, setShowRoomModal] = useState(false)
  const [roomCode, setRoomCode] = useState('')
  const [isCreatingRoom, setIsCreatingRoom] = useState(false)
  const [isJoiningRoom, setIsJoiningRoom] = useState(false)
  
  // 登录用户信息（来源于后端会话）
  const [userInfo, setUserInfo] = useState({
    id: 0,
    nickname: '',
    level: 1,
    coins: 0,
    diamonds: 0,
    kamaCoins: 0,
    avatar_url: '' as string | undefined,
  })

  // 初始化：检查登录态，不登录则跳转到 /login；已登录则写入 sessionStorage 供游戏页使用
  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
        const data = await res.json()
        if (!data?.authenticated) {
          router.push('/login')
          return
        }
        const u = data.user || {}
        const nextUser = {
          id: u.id || 0,
          nickname: u.nickname || u.username || `玩家${u.id || ''}`,
          level: 1,
          coins: 0,
          diamonds: 0,
          kamaCoins: 0,
          avatar_url: u.avatar_url as string | undefined,
        }
        setUserInfo(nextUser)
        // 提供给游戏页使用的轻量信息
        sessionStorage.setItem('gameUser', JSON.stringify({ id: nextUser.id, nickname: nextUser.nickname }))
      } catch (e) {
        router.push('/login')
      }
    }
    init()
  }, [router])

  // WebSocket连接
  const gameSocket = useGameSocket({ userId: userInfo.id, nickname: userInfo.nickname })

  // 获取用户卡玛币余额
  useEffect(() => {
    if (userInfo.id && gameSocket.socket && gameSocket.isConnected) {
      console.log('获取用户卡玛币余额...')
      gameSocket.socket.emit('get_kama_balance', { userId: userInfo.id }, (response: any) => {
        if (response.success) {
          console.log('卡玛币余额:', response.balance)
          setUserInfo(prev => ({
            ...prev,
            kamaCoins: response.balance
          }))
        } else {
          console.error('获取卡玛币余额失败:', response.error)
        }
      })
    }
  }, [userInfo.id, gameSocket.socket, gameSocket.isConnected])

  // 选择房间等级
  const handleGradeSelect = (grade: RoomGrade) => {
    // 检查玩家等级是否满足要求
    if (userInfo.level < grade.minLevel) {
      toast.error(`需要等级${grade.minLevel}才能进入${grade.name}`)
      return
    }
    
    // 检查卡玛币是否足够 - 每局游戏需要1个卡玛币作为入场费
    if (userInfo.kamaCoins < 1) {
      toast.error(`卡玛币不足，游戏需要1个卡玛币作为入场费`)
      return
    }
    
    setSelectedGrade(grade)
    setShowRoomModal(true)
  }

  // 创建房间
  const handleCreateRoom = async () => {
    if (!selectedGrade || !gameSocket.isConnected) {
      toast.error('请先连接到服务器')
      return
    }

    setIsCreatingRoom(true)
    try {
      const result = await gameSocket.createRoom({
        gameMode: 'classic',
        gradeId: selectedGrade.id,
        entryFee: selectedGrade.entryFee
      })

      if (result.success && result.roomCode) {
        toast.success(`房间创建成功: ${result.roomCode}`)
        sessionStorage.setItem('currentRoomCode', result.roomCode)
        sessionStorage.setItem('currentGrade', selectedGrade.id)
        
        // 跳转到游戏页面
        setTimeout(() => {
          router.push(`/multiplayer/game/${result.roomCode}`)
        }, 1000)
      } else {
        toast.error(result.error || '创建房间失败')
      }
    } catch (error) {
      console.error('创建房间失败:', error)
      toast.error('创建房间失败')
    } finally {
      setIsCreatingRoom(false)
    }
  }

  // 加入房间
  const handleJoinRoom = async () => {
    if (!roomCode || !selectedGrade || !gameSocket.isConnected) {
      toast.error('请输入房间代码')
      return
    }

    setIsJoiningRoom(true)
    try {
      const result = await gameSocket.joinRoom(roomCode)

      if (result.success) {
        toast.success('加入房间成功')
        sessionStorage.setItem('currentRoomCode', roomCode)
        sessionStorage.setItem('currentGrade', selectedGrade.id)
        
        // 跳转到游戏页面
        setTimeout(() => {
          router.push(`/multiplayer/game/${roomCode}`)
        }, 1000)
      } else {
        toast.error(result.error || '加入房间失败')
      }
    } catch (error) {
      console.error('加入房间失败:', error)
      toast.error('加入房间失败')
    } finally {
      setIsJoiningRoom(false)
    }
  }

  // 格式化数字显示
  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return `${(num / 10000).toFixed(0)}万`
    }
    return num.toLocaleString()
  }

  return (
    <div className="relative w-full max-w-sm mx-auto h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      <Toaster position="top-center" />
      
      {/* 背景遮罩 */}
      <div className="absolute inset-0 bg-black bg-opacity-30"></div>
      
      {/* 主内容区 */}
      <div className="relative z-10 flex flex-col h-full text-white">
        {/* 头部 */}
        <header className="p-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={userInfo.avatar_url || '/avatar1.jpg'} alt="avatar" className="w-12 h-12 rounded-full border border-yellow-400" />
            <div>
              <p className="font-bold text-lg">{userInfo.nickname || '玩家'}</p>
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <Coins className="w-4 h-4 mr-1 text-yellow-400" />
                  <span className="font-semibold">{userInfo.kamaCoins} 卡玛币</span>
                </div>
                <div className="flex items-center">
                  <span className="text-xs text-gray-300">Lv.{userInfo.level}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button className="bg-yellow-500/80 p-2 rounded-full shadow-lg hover:bg-yellow-500" onClick={() => router.push('/profile')}>
              <Settings className="w-5 h-5 text-white" />
            </button>
            <button className="bg-yellow-500/80 p-2 rounded-full shadow-lg hover:bg-yellow-500" onClick={() => router.push('/') }>
              <MessageSquare className="w-5 h-5 text-white" />
            </button>
          </div>
        </header>

        {/* 功能栏 */}
        <div className="px-4 flex justify-around items-center bg-black/20 py-2">
          <button className="flex flex-col items-center hover:scale-110 transition-transform">
            <div className="p-2 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-lg">
              <Store className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs mt-1">商城</span>
          </button>
          <button className="flex flex-col items-center hover:scale-110 transition-transform">
            <div className="p-2 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs mt-1">图鉴</span>
          </button>
          <button className="flex flex-col items-center hover:scale-110 transition-transform">
            <div className="p-2 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs mt-1">活动</span>
          </button>
        </div>

        {/* 主要内容区 - 房间选择 */}
        <main className="flex-grow flex items-center justify-center px-8">
          <div className="grid grid-cols-2 gap-4 w-full">
            {roomGrades.map((grade, index) => (
              <motion.button
                key={grade.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleGradeSelect(grade)}
                className={`bg-gradient-to-b ${grade.bgGradient} rounded-xl p-4 text-center shadow-lg border-4 ${grade.borderColor} hover:scale-105 transition-transform`}
              >
                <h3 className="text-xl font-bold">{grade.name}</h3>
                <p className="text-sm opacity-90">{grade.description}</p>
                {grade.entryFee > 0 && (
                  <div className="mt-2 flex items-center justify-center">
                    <Coins className="w-4 h-4 mr-1 text-yellow-300" />
                    <span className="text-xs">{formatNumber(grade.entryFee)}</span>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </main>

        {/* 世界消息 */}
        <div className="px-4 mb-4">
          <div className="bg-black/30 rounded-full px-4 py-1">
            <p className="text-sm text-yellow-300">
              {gameSocket.isConnected ? '✅ 已连接到服务器' : '⏳ 正在连接服务器...'}
            </p>
          </div>
        </div>

        {/* 底部导航 */}
        <footer className="p-4">
          <div className="flex justify-around items-center bg-black/20 p-2 rounded-full">
            <button className="flex flex-col items-center text-white hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
              <span className="text-xs">排行榜</span>
            </button>
            <button className="flex flex-col items-center text-white hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
              <span className="text-xs">好友</span>
            </button>
            <button 
              onClick={() => router.push('/')}
              className="bg-yellow-500 p-4 rounded-full -mt-8 border-4 border-yellow-300 shadow-xl hover:scale-110 transition-transform"
            >
              <Play className="w-8 h-8 text-white" />
            </button>
            <button className="flex flex-col items-center text-white hover:scale-110 transition-transform">
              <Activity className="w-6 h-6" />
              <span className="text-xs">活动</span>
            </button>
            <button className="flex flex-col items-center text-white hover:scale-110 transition-transform">
              <MoreHorizontal className="w-6 h-6" />
              <span className="text-xs">更多</span>
            </button>
          </div>
        </footer>
      </div>

      {/* 房间模态框 */}
      {showRoomModal && selectedGrade && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 w-11/12 max-w-sm"
          >
            <h2 className="text-2xl font-bold text-white mb-4 text-center">
              {selectedGrade.name}
            </h2>
            
            <div className="space-y-4">
              {/* 创建房间 */}
              <button
                onClick={handleCreateRoom}
                disabled={isCreatingRoom || !gameSocket.isConnected}
                className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-bold hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingRoom ? '创建中...' : '创建房间'}
              </button>

              {/* 分隔线 */}
              <div className="flex items-center">
                <div className="flex-1 h-px bg-gray-600"></div>
                <span className="px-4 text-gray-400">或</span>
                <div className="flex-1 h-px bg-gray-600"></div>
              </div>

              {/* 加入房间 */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="输入房间代码"
                  maxLength={6}
                  className="w-full px-4 py-3 rounded-lg bg-gray-700 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={!roomCode || isJoiningRoom || !gameSocket.isConnected}
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-lg font-bold hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isJoiningRoom ? '加入中...' : '加入房间'}
                </button>
              </div>

              {/* 房间信息 */}
              <div className="bg-gray-700/50 rounded-lg p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">等级要求:</span>
                  <span className="text-white">Lv.{selectedGrade.minLevel}-{selectedGrade.maxLevel}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">入场费:</span>
                  <span className="text-yellow-400 flex items-center">
                    <Coins className="w-4 h-4 mr-1" />
                    1 卡玛币
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">游戏模式:</span>
                  <span className="text-white">4人对战</span>
                </div>
              </div>

              {/* 关闭按钮 */}
              <button
                onClick={() => {
                  setShowRoomModal(false)
                  setSelectedGrade(null)
                  setRoomCode('')
                }}
                className="w-full bg-gray-700 text-gray-300 py-3 rounded-lg font-bold hover:bg-gray-600"
              >
                取消
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
