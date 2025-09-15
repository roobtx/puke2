import type { Metadata, Viewport } from 'next'
import './globals.css'
import UserNav from '@/components/UserNav'

export const metadata: Metadata = {
  title: '乘除法卡玛牌游戏',
  description: '一个有趣的数学卡牌游戏，提升计算能力',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '卡玛牌游戏'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#4F46E5'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh">
      <head>
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className="touch-manipulation">
        <UserNav />
        {children}
      </body>
    </html>
  )
}
