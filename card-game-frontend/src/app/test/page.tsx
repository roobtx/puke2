'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { toast, Toaster } from 'react-hot-toast'
import { initDatabase, getCards, getRandomCards, createUser, getLeaderboard, healthCheck } from '@/lib/api'

export default function TestPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [testResults, setTestResults] = useState<{ [key: string]: any }>({})

  const runTest = async (testName: string, testFn: () => Promise<any>) => {
    setIsLoading(true)
    try {
      const result = await testFn()
      setTestResults(prev => ({
        ...prev,
        [testName]: { success: true, data: result, error: null }
      }))
      toast.success(`${testName} 测试通过`)
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [testName]: { success: false, data: null, error: error instanceof Error ? error.message : '未知错误' }
      }))
      toast.error(`${testName} 测试失败`)
    } finally {
      setIsLoading(false)
    }
  }

  const tests = [
    {
      name: '健康检查',
      key: 'health',
      fn: healthCheck
    },
    {
      name: '数据库初始化',
      key: 'initDb',
      fn: initDatabase
    },
    {
      name: '获取所有卡牌',
      key: 'getAllCards',
      fn: () => getCards()
    },
    {
      name: '获取工具牌',
      key: 'getToolCards',
      fn: () => getCards('tool')
    },
    {
      name: '获取目标牌',
      key: 'getTargetCards',
      fn: () => getCards('target')
    },
    {
      name: '随机获取卡牌',
      key: 'getRandomCards',
      fn: () => getRandomCards(4, 4)
    },
    {
      name: '创建用户',
      key: 'createUser',
      fn: () => createUser({ username: `test_${Date.now()}`, nickname: '测试用户' })
    },
    {
      name: '获取排行榜',
      key: 'getLeaderboard',
      fn: () => getLeaderboard(5, 'score')
    }
  ]

  const runAllTests = async () => {
    setIsLoading(true)
    setTestResults({})
    
    for (const test of tests) {
      await runTest(test.name, test.fn)
      // 等待一下避免请求过于频繁
      await new Promise(resolve => setTimeout(resolve, 500))
    }
    
    setIsLoading(false)
    toast.success('所有测试完成')
  }

  const clearResults = () => {
    setTestResults({})
    toast.success('测试结果已清空')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Toaster position="top-center" />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-2xl sm:text-4xl font-bold text-indigo-600 mb-4">🧪 功能测试</h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-6 sm:mb-8">
            测试前后端API连接和功能
          </p>
          <Link href="/" className="btn-secondary">
            返回首页
          </Link>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-8"
        >
          <div className="flex justify-center gap-4">
            <button
              onClick={runAllTests}
              disabled={isLoading}
              className="btn-primary disabled:opacity-50"
            >
              {isLoading ? '测试中...' : '🚀 运行所有测试'}
            </button>
            <button
              onClick={clearResults}
              className="btn-secondary"
            >
              🗑️ 清空结果
            </button>
          </div>
        </motion.div>

        {/* Individual Tests */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🎯 单项测试</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tests.map((test) => (
              <div key={test.key} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-gray-700">{test.name}</h3>
                  <div className="flex items-center">
                    {testResults[test.key] && (
                      <span className={`w-3 h-3 rounded-full mr-2 ${
                        testResults[test.key].success ? 'bg-green-500' : 'bg-red-500'
                      }`}></span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => runTest(test.name, test.fn)}
                  disabled={isLoading}
                  className="w-full btn-secondary disabled:opacity-50"
                >
                  运行测试
                </button>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Test Results */}
        {Object.keys(testResults).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6">📋 测试结果</h2>
            
            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {Object.values(testResults).filter(r => r.success).length}
                </div>
                <div className="text-sm text-gray-600">通过</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  {Object.values(testResults).filter(r => !r.success).length}
                </div>
                <div className="text-sm text-gray-600">失败</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {Object.keys(testResults).length}
                </div>
                <div className="text-sm text-gray-600">总计</div>
              </div>
            </div>

            {/* Detailed Results */}
            <div className="space-y-4">
              {Object.entries(testResults).map(([testName, result]) => (
                <div key={testName} className={`p-4 rounded-lg border-l-4 ${
                  result.success ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-800">{testName}</h3>
                    <span className={`px-2 py-1 rounded text-sm font-semibold ${
                      result.success ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'
                    }`}>
                      {result.success ? '✅ 通过' : '❌ 失败'}
                    </span>
                  </div>
                  
                  {result.error && (
                    <div className="mb-2">
                      <p className="text-red-600 text-sm font-medium">错误信息:</p>
                      <code className="text-xs bg-red-100 p-2 rounded block mt-1">{result.error}</code>
                    </div>
                  )}
                  
                  {result.data && (
                    <details className="mt-2">
                      <summary className="text-sm text-gray-600 cursor-pointer hover:text-gray-800">
                        查看响应数据
                      </summary>
                      <pre className="text-xs bg-gray-100 p-3 rounded mt-2 overflow-x-auto">
                        {JSON.stringify(result.data, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* API Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-8 bg-white rounded-xl shadow-lg p-6"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6">🔗 API 状态</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-3">后端 API 地址</h3>
              <div className="space-y-2">
                <div className="flex items-center">
                  <code className="bg-gray-100 px-2 py-1 rounded text-sm flex-1">
                    {process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'}
                  </code>
                  <a
                    href={process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3002'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    🔗
                  </a>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibent mb-3">可用端点</h3>
              <div className="space-y-1 text-sm">
                <div><code className="text-green-600">GET</code> <code>/api/cards</code></div>
                <div><code className="text-blue-600">POST</code> <code>/api/cards</code></div>
                <div><code className="text-blue-600">POST</code> <code>/api/users</code></div>
                <div><code className="text-green-600">GET</code> <code>/api/leaderboard</code></div>
                <div><code className="text-blue-600">POST</code> <code>/api/init-db</code></div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Game Logic Test */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.0 }}
          className="mt-8 bg-white rounded-xl shadow-lg p-6"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-6">🎮 游戏逻辑测试</h2>
          
          <div className="grid md:grid-cols-3 gap-4">
            <Link href="/game/beginner" className="p-4 border rounded-lg hover:shadow-md transition-shadow text-center">
              <div className="text-2xl mb-2">🎯</div>
              <div className="font-semibold">入门模式</div>
              <div className="text-sm text-gray-600">测试乘法计算</div>
            </Link>
            
            <Link href="/game/classic" className="p-4 border rounded-lg hover:shadow-md transition-shadow text-center">
              <div className="text-2xl mb-2">🧠</div>
              <div className="font-semibold">经典模式</div>
              <div className="text-sm text-gray-600">测试四则运算</div>
            </Link>
            
            <Link href="/game/expert" className="p-4 border rounded-lg hover:shadow-md transition-shadow text-center">
              <div className="text-2xl mb-2">⚡</div>
              <div className="font-semibold">高手模式</div>
              <div className="text-sm text-gray-600">测试限时抢答</div>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}