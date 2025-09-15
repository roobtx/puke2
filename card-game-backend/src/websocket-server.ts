import { createServer } from 'http'
import { GameWebSocketServer } from './lib/websocket'
import { initDatabase, insertInitialData } from './lib/database'

async function startWebSocketServer() {
  try {
    // 初始化数据库
    console.log('正在初始化数据库...')
    await initDatabase()
    await insertInitialData()
    console.log('数据库初始化完成')

    // 创建HTTP服务器用于WebSocket
    const httpServer = createServer()
    
    // 创建WebSocket游戏服务器
    const gameServer = new GameWebSocketServer(httpServer)
    
    const PORT = process.env.WEBSOCKET_PORT || 3003
    
    httpServer.listen(PORT, () => {
      console.log(`🚀 WebSocket游戏服务器已启动`)
      console.log(`📡 端口: ${PORT}`)
      console.log(`🌐 允许连接的前端地址: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`)
      console.log(`⚡ 准备接受游戏连接...`)
    })

    // 优雅关闭
    process.on('SIGTERM', () => {
      console.log('正在关闭WebSocket服务器...')
      httpServer.close(() => {
        console.log('WebSocket服务器已关闭')
        process.exit(0)
      })
    })

    process.on('SIGINT', () => {
      console.log('正在关闭WebSocket服务器...')
      httpServer.close(() => {
        console.log('WebSocket服务器已关闭')
        process.exit(0)
      })
    })

  } catch (error) {
    console.error('WebSocket服务器启动失败:', error)
    process.exit(1)
  }
}

// 启动服务器
startWebSocketServer()