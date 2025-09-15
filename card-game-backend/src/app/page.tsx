export default function Home() {
  return (
    <div className="container mx-auto p-8">
      <h1 className="text-2xl font-bold mb-4">卡玛牌游戏 API 服务</h1>
      <p className="text-gray-600 mb-4">后端 API 服务正在运行在端口 3002</p>
      
      <div className="bg-gray-100 p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">可用的 API 端点:</h2>
        <ul className="space-y-2">
          <li><code className="bg-blue-100 px-2 py-1 rounded">POST /api/init-db</code> - 初始化数据库</li>
          <li><code className="bg-blue-100 px-2 py-1 rounded">GET /api/cards</code> - 获取卡牌数据</li>
          <li><code className="bg-blue-100 px-2 py-1 rounded">POST /api/users</code> - 创建用户</li>
          <li><code className="bg-blue-100 px-2 py-1 rounded">GET /api/leaderboard</code> - 获取排行榜</li>
          <li><code className="bg-blue-100 px-2 py-1 rounded">POST /api/game/records</code> - 保存游戏记录</li>
        </ul>
      </div>
    </div>
  )
}