"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

type AuthUser = {
  id: number
  username?: string
  nickname?: string
  avatar_url?: string
}

export default function HomeTopNav() {
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
        const data = await res.json()
        if (!cancelled && data?.authenticated) {
          setUser(data.user)
          const nickname = data.user.nickname || data.user.username || `玩家${data.user.id}`
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('gameUser', JSON.stringify({ id: data.user.id, nickname }))
          }
        } else if (!cancelled) {
          setUser(null)
        }
      } catch {
        if (!cancelled) setUser(null)
      }
    }
    run()
    return () => { cancelled = true }
  }, [])

  return (
    <nav className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur border-b border-gray-200">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold">卡</div>
            <span className="font-semibold text-gray-800 hidden sm:inline">乘除法卡玛牌</span>
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-6 text-sm text-gray-700">
          <Link href="/multiplayer" className="hover:text-indigo-600">多人对战</Link>
          <Link href="/game/classic" className="hover:text-indigo-600">单人练习</Link>
          <Link href="/leaderboard" className="hover:text-indigo-600">排行榜</Link>
          <Link href="/rules" className="hover:text-indigo-600">游戏规则</Link>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Link href="/profile" className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={user.avatar_url || '/avatar1.jpg'} alt="avatar" className="w-8 h-8 rounded-full border" />
              <span className="text-sm text-gray-800 hidden sm:inline">{user.nickname || user.username || `玩家${user.id}`}</span>
            </Link>
          ) : (
            <Link href="/login" className="btn-secondary text-sm py-2 px-3">微信登录</Link>
          )}
        </div>
      </div>
    </nav>
  )
}

