"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

type AuthUser = {
  id: number
  username?: string
  nickname?: string
  avatar_url?: string
}

export default function UserNav() {
  const pathname = usePathname()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
        const data = await res.json()
        if (!cancelled && data?.authenticated) {
          setUser(data.user)
          // 便于其他页面（如socket）使用
          const nickname = data.user.nickname || data.user.username || `玩家${data.user.id}`
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('gameUser', JSON.stringify({ id: data.user.id, nickname }))
          }
        } else if (!cancelled) {
          setUser(null)
        }
      } catch {
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [])

  // 首页采用顶部导航栏，这里隐藏浮动导航，避免重复
  if (loading || pathname === '/') return null

  return (
    <div className="fixed top-3 right-4 z-50">
      {user ? (
        <Link href="/profile" className="flex items-center gap-2 bg-white/80 hover:bg-white shadow rounded-full pl-2 pr-3 py-1 backdrop-blur transition-colors">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={user.avatar_url || '/avatar1.jpg'} alt="avatar" className="w-7 h-7 rounded-full border" />
          <span className="text-sm text-gray-700 font-medium">{user.nickname || user.username || `玩家${user.id}`}</span>
        </Link>
      ) : (
        <Link href="/login" className="btn-secondary text-sm py-2 px-3">微信登录</Link>
      )}
    </div>
  )
}
