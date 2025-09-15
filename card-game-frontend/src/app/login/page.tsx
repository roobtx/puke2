"use client"

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'

type AuthStatus = {
  success: boolean
  authenticated: boolean
  user?: { id: number; username?: string; nickname?: string; avatar_url?: string }
  error?: string
}

export default function LoginPage() {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [stateCode, setStateCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingQr, setLoadingQr] = useState(false)

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/status`, { credentials: 'include' })
      const data: AuthStatus = await res.json()
      if (data.authenticated) {
        window.location.href = '/profile'
      }
    } catch (e) {
      // ignore
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const startPolling = (state: string) => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/poll/${state}`, { credentials: 'include' })
        const data = await res.json()
        if (data.success && data.authenticated) {
          clearInterval(timer)
          window.location.href = '/profile'
        }
      } catch (e) {
        // ignore
      }
    }, 2000)

    // auto stop after 5 minutes
    setTimeout(() => clearInterval(timer), 5 * 60 * 1000)
  }

  const handleGenerateQr = async () => {
    setError(null)
    setLoadingQr(true)
    try {
      const res = await fetch(`${API_BASE}/api/auth/qr`, { credentials: 'include' })
      const data = await res.json()
      if (data.success) {
        setQrDataUrl(data.qrCode)
        setStateCode(data.state)
        startPolling(data.state)
      } else {
        setError(data.error || '二维码生成失败')
      }
    } catch (e: any) {
      setError(e?.message || '二维码生成失败')
    } finally {
      setLoadingQr(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-10 max-w-xl">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-2xl font-semibold text-gray-800 mb-2">微信登录</h1>
          <p className="text-gray-500 mb-6">选择你喜欢的登录方式</p>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-red-600 text-sm">{error}</div>
          )}

          <div className="mb-6">
            <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-4 flex items-center justify-center min-h-[220px]">
              {!qrDataUrl ? (
                <div className="text-gray-500 text-sm">
                  {loadingQr ? '二维码加载中...' : '点击下方按钮生成二维码'}
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt="WeChat QR" className="w-56 h-56" />
              )}
            </div>
            <button onClick={handleGenerateQr} className="btn-secondary w-full mt-4">
              {loadingQr ? '生成中...' : '扫码登录（电脑）'}
            </button>
          </div>

          <a
            href={`${API_BASE}/api/auth/login`}
            className="btn-primary w-full text-center block"
          >
            使用微信一键登录（手机/微信内）
          </a>

          <div className="text-center text-sm text-gray-400 mt-6">
            <Link className="underline" href="/">返回首页</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

