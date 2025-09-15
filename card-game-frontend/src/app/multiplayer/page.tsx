'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'

export default function MultiplayerPage() {
  const router = useRouter()

  useEffect(() => {
    // 自动重定向到游戏大厅
    router.push('/multiplayer/lobby')
  }, [router])

  // 显示重定向加载页面
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-lg p-8 text-center"
          >
            <div className="text-6xl mb-4">🎮</div>
            <h2 className="text-2xl font-bold text-gray-700 mb-4">正在进入游戏大厅...</h2>
            <p className="text-gray-600 mb-6">即将重定向到多人游戏大厅</p>
            <div className="space-y-3">
              <Link href="/multiplayer/lobby" className="btn-primary w-full">
                立即进入大厅
              </Link>
              <Link href="/" className="btn-outline w-full">
                返回首页
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}