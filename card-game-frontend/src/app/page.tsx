'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { healthCheck, initDatabase } from '@/lib/api'
import { toast, Toaster } from 'react-hot-toast'
import HomeTopNav from '@/components/HomeTopNav'

export default function Home() {
  const [isBackendConnected, setIsBackendConnected] = useState<boolean | null>(null)
  const [isInitializing, setIsInitializing] = useState(false)

  useEffect(() => {
    checkBackendConnection()
  }, [])

  const checkBackendConnection = async () => {
    try {
      const isHealthy = await healthCheck()
      setIsBackendConnected(isHealthy)
      
      if (!isHealthy) {
        toast.error('后端服务连接失败，请确保后端服务已启动在 http://localhost:3002')
      }
    } catch (error) {
      setIsBackendConnected(false)
      toast.error('无法连接到后端服务')
    }
  }

  const handleInitDatabase = async () => {
    setIsInitializing(true)
    try {
      const response = await initDatabase()
      if (response.success) {
        toast.success(response.message || '数据库初始化成功')
        setIsBackendConnected(true)
      } else {
        toast.error(response.error || '数据库初始化失败')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '数据库初始化失败')
    } finally {
      setIsInitializing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <HomeTopNav />
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* 标题区域 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            乘除法卡玛牌
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            有趣的数学卡牌游戏，提升你的计算能力
          </p>
          
          {/* 后端连接状态 */}
          <div className="flex justify-center items-center gap-2 mb-8">
            <div className={`w-3 h-3 rounded-full ${isBackendConnected === true ? 'bg-green-500' : isBackendConnected === false ? 'bg-red-500' : 'bg-yellow-500'}`}></div>
            <span className="text-sm">
              {isBackendConnected === true ? '后端服务已连接' : isBackendConnected === false ? '后端服务未连接' : '检查连接中...'}
            </span>
          </div>

          {/* 初始化数据库按钮 */}
          {!isBackendConnected && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleInitDatabase}
              disabled={isInitializing}
              className="btn-primary mb-8"
            >
              {isInitializing ? '初始化中...' : '初始化数据库'}
            </motion.button>
          )}
        </motion.div>

        {/* 游戏模式选择 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="max-w-4xl mx-auto"
        >
          <h2 className="text-2xl font-semibold text-center mb-8 text-gray-800">
            选择游戏模式
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {/* 入门模式 */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🎯</span>
                </div>
                <h3 className="text-xl font-semibold mb-2 text-green-600">入门模式</h3>
                <p className="text-gray-600 mb-4">使用乘法口诀表计算，适合数学初学者</p>
                <ul className="text-sm text-gray-500 mb-6 space-y-1">
                  <li>• 只使用乘法运算</li>
                  <li>• 选择2张工具牌</li>
                  <li>• 无时间限制</li>
                </ul>
                <Link href="/game/beginner" className={`block w-full text-center btn-primary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
                  开始游戏
                </Link>
              </div>
            </motion.div>

            {/* 4人对战模式 */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow border-2 border-blue-200"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🎮</span>
                </div>
                <h3 className="text-xl font-semibold mb-2 text-blue-600">4人对战模式</h3>
                <p className="text-gray-600 mb-4">多人竞技，轮流计算，抢夺目标卡牌</p>
                <ul className="text-sm text-gray-500 mb-6 space-y-1">
                  <li>• 4名玩家竞技</li>
                  <li>• 轮流回合制</li>
                  <li>• 抢夺桌面卡牌</li>
                </ul>
                <Link href="/multiplayer" className={`block w-full text-center btn-primary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
                  开始对战
                </Link>
              </div>
            </motion.div>

            {/* 高手模式 */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">⚡</span>
                </div>
                <h3 className="text-xl font-semibold mb-2 text-purple-600">高手模式</h3>
                <p className="text-gray-600 mb-4">快速抢答模式，计算错误有惩罚机制</p>
                <ul className="text-sm text-gray-500 mb-6 space-y-1">
                  <li>• 5秒时间限制</li>
                  <li>• 计算错误退牌</li>
                  <li>• 快速抢答</li>
                </ul>
                <Link href="/game/expert" className={`block w-full text-center btn-primary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
                  开始游戏
                </Link>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* 其他功能链接 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12"
        >
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/game/classic" className={`btn-secondary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
              🧠 单人练习
            </Link>
            <Link href="/rules" className="btn-secondary">
              游戏规则
            </Link>
            <Link href="/leaderboard" className={`btn-secondary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
              排行榜
            </Link>
            <Link href="/test" className={`btn-secondary ${!isBackendConnected ? 'opacity-50 pointer-events-none' : ''}`}>
              功能测试
            </Link>
            <Link href="/login" className="btn-secondary">
              微信登录
            </Link>
          </div>
        </motion.div>

        {/* 特色介绍 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-16 max-w-3xl mx-auto"
        >
          <h2 className="text-2xl font-semibold text-center mb-8 text-gray-800">
            游戏特色
          </h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl">🎮</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">三种游戏模式</h3>
              <p className="text-gray-600">入门、经典、高手三种难度，满足不同水平的玩家</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl">🃏</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">54张精美卡牌</h3>
              <p className="text-gray-600">27张工具牌 + 27张目标牌，王牌可变化为任意数字</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl">🏆</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">实时排行榜</h3>
              <p className="text-gray-600">与其他玩家比拼积分和胜率，展示你的数学能力</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl">📱</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">响应式设计</h3>
              <p className="text-gray-600">适配手机、平板、电脑等各种设备，随时随地畅玩</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
