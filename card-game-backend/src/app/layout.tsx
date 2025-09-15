import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '卡玛牌游戏 API',
  description: '卡玛牌游戏后端 API 服务',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  )
}