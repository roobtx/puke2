"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

type AuthStatus = {
  success: boolean
  authenticated: boolean
  user?: { id: number; username?: string; nickname?: string; avatar_url?: string; city?: string; province?: string; country?: string }
}

export default function ProfilePage() {
  const [status, setStatus] = useState<AuthStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
        const data: AuthStatus = await res.json()
        setStatus(data)
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  const logout = async () => {
    await fetch(`${API_BASE}/api/auth/logout`, { credentials: 'include' })
    window.location.href = '/'
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">加载中...</div>
  }

  if (!status?.authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white shadow rounded-xl p-8 text-center">
          <p className="text-gray-600 mb-4">你还没有登录</p>
          <Link className="btn-primary" href="/login">去登录</Link>
        </div>
      </div>
    )
  }

  const user = status.user!
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-xl">
        <div className="bg-white rounded-2xl shadow p-6">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={user.avatar_url || '/avatar1.jpg'} alt="avatar" className="w-16 h-16 rounded-full border" />
            <div>
              <div className="text-lg font-semibold">{user.nickname || user.username || '玩家'}</div>
              <div className="text-sm text-gray-500">ID: {user.id}</div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Link href="/multiplayer" className="btn-primary">进入对战大厅</Link>
            <button className="btn-secondary" onClick={logout}>退出登录</button>
          </div>
        </div>
      </div>
    </div>
  )
}
