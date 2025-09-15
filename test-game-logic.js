const io = require('socket.io-client')

console.log('🎮 开始测试游戏逻辑修复')

const socket = io('http://localhost:3012')

socket.on('connect', () => {
  console.log('✅ 连接到WebSocket服务器')
  
  // 创建房间
  socket.emit('create_room', { gameMode: 'classic', roomLevel: 'lobby' })
})

socket.on('room_created', (data) => {
  console.log(`🏠 房间创建成功: ${data.roomCode}`)
  
  // 添加3个AI玩家
  console.log('📋 添加3个AI玩家...')
  for (let i = 0; i < 3; i++) {
    setTimeout(() => {
      socket.emit('add_bot_player', { roomCode: data.roomCode })
    }, i * 500)
  }
  
  // 3秒后开始游戏
  setTimeout(() => {
    console.log('🚀 开始游戏...')
    socket.emit('start_game', { roomCode: data.roomCode })
  }, 3000)
})

socket.on('bot_added', (data) => {
  console.log(`🤖 AI加入: ${data.bot.nickname}`)
})

socket.on('game_started', (data) => {
  console.log('✅ 游戏开始！')
  console.log(`📊 初始状态: ${data.gameState.players.length}名玩家`)
})

let roundCount = 0
let lastTableTools = 0

socket.on('game_state_update', (gameState) => {
  roundCount++
  
  const tableToolsCount = gameState.toolsOnTable?.length || 0
  const scores = gameState.players.map(p => p.score).filter(s => s > 0)
  
  // 检测工具牌是否放在桌面
  if (tableToolsCount > lastTableTools) {
    console.log(`\n✅ 检测到修复生效！`)
    console.log(`🔧 桌面工具牌增加: ${lastTableTools} → ${tableToolsCount}`)
    console.log(`📝 这证明AI使用的工具牌被正确放置在桌面上了！`)
    lastTableTools = tableToolsCount
  }
  
  // 显示得分
  if (scores.length > 0) {
    const totalScore = scores.reduce((a, b) => a + b, 0)
    console.log(`🏆 当前总得分: ${totalScore}`)
  }
  
  // 如果轮到玩家，自动跳过
  if (gameState.currentPlayer?.isHuman) {
    socket.emit('skip_turn', { roomCode: gameState.roomCode })
  }
  
  // 10轮后断开
  if (roundCount > 10) {
    console.log('\n📊 测试结果总结:')
    console.log(`桌面工具牌最终数量: ${tableToolsCount}`)
    
    if (tableToolsCount > 0) {
      console.log('✅ 修复验证成功！工具牌正确放置在桌面')
    } else {
      console.log('❌ 修复失败：工具牌未放置在桌面')
    }
    
    socket.disconnect()
    process.exit(0)
  }
})

socket.on('error', (error) => {
  console.error('❌ 错误:', error)
})

setTimeout(() => {
  console.log('⏱️ 测试超时')
  process.exit(1)
}, 30000)