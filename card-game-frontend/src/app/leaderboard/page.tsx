'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'
import { getLeaderboard } from '@/lib/api'
import { LeaderboardEntry } from '@/types/game'

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'score' | 'wins' | 'win_rate'>('score')
  const [limit, setLimit] = useState(10)

  useEffect(() => {
    fetchLeaderboard()
  }, [sortBy, limit])

  const fetchLeaderboard = async () => {
    setIsLoading(true)
    try {
      const response = await getLeaderboard(limit, sortBy)
      if (response.success && response.data) {
        setLeaderboard(response.data.leaderboard)
      } else {
        toast.error('排行榜加载失败')
        // Show mock data if API fails
        setLeaderboard([])
      }
    } catch (error) {
      console.error('Fetch leaderboard error:', error)
      toast.error(error instanceof Error ? error.message : '排行榜加载失败')
      // Show mock data
      setLeaderboard([])
    } finally {
      setIsLoading(false)
    }
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return '🥇'
      case 2: return '🥈'
      case 3: return '🥉'
      default: return `#${rank}`
    }
  }

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'text-yellow-500'
      case 2: return 'text-gray-400'
      case 3: return 'text-amber-600'
      default: return 'text-gray-600'
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">正在加载排行榜...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-2xl sm:text-4xl font-bold text-purple-600 mb-4">🏆 排行榜</h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-6 sm:mb-8">
            展示最优秀的卡玛牌玩家
          </p>
          <Link href="/" className="btn-secondary">
            返回首页
          </Link>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-8"
        >
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start sm:items-center w-full sm:w-auto">
              <label className="text-gray-700 font-semibold">排序方式:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'score' | 'wins' | 'win_rate')}
                className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-auto"
              >
                <option value="score">总积分</option>
                <option value="wins">胜利次数</option>
                <option value="win_rate">胜率</option>
              </select>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start sm:items-center w-full sm:w-auto">
              <label className="text-gray-700 font-semibold">显示数量:</label>
              <div className="flex gap-3 items-center w-full sm:w-auto">
                <select
                  value={limit}
                  onChange={(e) => setLimit(parseInt(e.target.value))}
                  className="px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 flex-1 sm:flex-none"
                >
                <option value={10}>前10名</option>
                <option value={20}>前20名</option>
                <option value={50}>前50名</option>
              </select>
              
                <button onClick={fetchLeaderboard} className="btn-primary whitespace-nowrap">
                  刷新
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-6"
        >
          {leaderboard.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎮</div>
              <h3 className="text-2xl font-semibold text-gray-600 mb-2">暂无排行数据</h3>
              <p className="text-gray-500 mb-6">
                还没有玩家上榜，赶快开始游戏成为第一名吧！
              </p>
              <Link href="/game/beginner" className="btn-primary">
                开始游戏
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                {sortBy === 'score' && '🏅 积分排行榜'}
                {sortBy === 'wins' && '🎯 胜利排行榜'}
                {sortBy === 'win_rate' && '📊 胜率排行榜'}
              </h2>
              
              {/* Top 3 Podium */}
              {leaderboard.length >= 3 && (
                <div className="flex justify-center items-end mb-8 gap-4">
                  {/* 2nd Place */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 }}
                    className="text-center"
                  >
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-2xl">🥈</span>
                    </div>
                    <div className="bg-gradient-to-t from-gray-200 to-gray-100 rounded-lg p-4 h-24 flex flex-col justify-center">
                      <div className="font-bold text-gray-800">{leaderboard[1]?.user.nickname || leaderboard[1]?.user.username}</div>
                      <div className="text-sm text-gray-600">
                        {sortBy === 'score' && `${leaderboard[1]?.score}分`}
                        {sortBy === 'wins' && `${leaderboard[1]?.wins}胜`}
                        {sortBy === 'win_rate' && `${leaderboard[1]?.win_rate}%`}
                      </div>
                    </div>
                  </motion.div>

                  {/* 1st Place */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="text-center"
                  >
                    <div className="w-24 h-24 bg-gradient-to-br from-yellow-300 to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <span className="text-3xl">👑</span>
                    </div>
                    <div className="bg-gradient-to-t from-yellow-200 to-yellow-100 rounded-lg p-4 h-32 flex flex-col justify-center border-2 border-yellow-300">
                      <div className="font-bold text-yellow-800 text-lg">{leaderboard[0]?.user.nickname || leaderboard[0]?.user.username}</div>
                      <div className="text-yellow-700">
                        {sortBy === 'score' && `${leaderboard[0]?.score}分`}
                        {sortBy === 'wins' && `${leaderboard[0]?.wins}胜`}
                        {sortBy === 'win_rate' && `${leaderboard[0]?.win_rate}%`}
                      </div>
                    </div>
                  </motion.div>

                  {/* 3rd Place */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.7 }}
                    className="text-center"
                  >
                    <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-2xl">🥉</span>
                    </div>
                    <div className="bg-gradient-to-t from-amber-200 to-amber-100 rounded-lg p-4 h-24 flex flex-col justify-center">
                      <div className="font-bold text-amber-800">{leaderboard[2]?.user.nickname || leaderboard[2]?.user.username}</div>
                      <div className="text-sm text-amber-700">
                        {sortBy === 'score' && `${leaderboard[2]?.score}分`}
                        {sortBy === 'wins' && `${leaderboard[2]?.wins}胜`}
                        {sortBy === 'win_rate' && `${leaderboard[2]?.win_rate}%`}
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}

              {/* Full Leaderboard Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">排名</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">玩家</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">等级</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">总积分</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">胜利</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">总局</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">胜率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry, index) => (
                      <motion.tr
                        key={entry.user.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 * index }}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                          entry.rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-orange-50' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <span className={`text-lg font-bold ${getRankColor(entry.rank)}`}>
                            {getRankIcon(entry.rank)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-semibold text-gray-800">
                              {entry.user.nickname || entry.user.username}
                            </div>
                            <div className="text-sm text-gray-500">
                              @{entry.user.username}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-semibold">
                            Lv.{entry.user.level}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-purple-600">{entry.score.toLocaleString()}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-semibold text-green-600">{entry.wins}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-gray-600">{entry.total_games}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`font-semibold ${
                            entry.win_rate >= 80 ? 'text-green-600' :
                            entry.win_rate >= 60 ? 'text-blue-600' :
                            entry.win_rate >= 40 ? 'text-orange-600' : 'text-red-600'
                          }`}>
                            {entry.win_rate}%
                          </span>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </motion.div>

        {/* Stats Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-8 bg-white rounded-xl shadow-lg p-6"
        >
          <h3 className="text-base sm:text-lg font-semibold mb-4 text-center">📈 排行榜统计</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{leaderboard.length}</div>
              <div className="text-sm text-gray-600">上榜玩家</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {leaderboard.reduce((sum, entry) => sum + entry.total_games, 0)}
              </div>
              <div className="text-sm text-gray-600">总游戏局数</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {Math.max(...leaderboard.map(entry => entry.score), 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">最高积分</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {leaderboard.length > 0 
                  ? Math.round(leaderboard.reduce((sum, entry) => sum + entry.win_rate, 0) / leaderboard.length)
                  : 0}%
              </div>
              <div className="text-sm text-gray-600">平均胜率</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}