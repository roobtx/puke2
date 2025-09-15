'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'

export default function RulesPage() {
  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-cyan-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          {...fadeInUp}
          className="text-center mb-8 sm:mb-12"
        >
          <h1 className="text-2xl sm:text-4xl font-bold text-indigo-600 mb-4">📋 游戏规则</h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-6 sm:mb-8">
            乘除法卡玛牌 - 数学运算卡牌游戏完整规则
          </p>
          <Link href="/" className="btn-secondary">
            返回首页
          </Link>
        </motion.div>

        {/* Game Overview */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🎮 游戏概述</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3 text-blue-600">游戏目标</h3>
              <p className="text-gray-600">
                使用工具牌上的数字进行数学运算，计算出目标牌上的数值。
                获得所有目标牌的玩家获胜！
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-3 text-green-600">卡牌组成</h3>
              <ul className="text-gray-600 space-y-1">
                <li>• 总共54张卡牌</li>
                <li>• 27张工具牌（红、蓝、黑各9张）</li>
                <li>• 27张目标牌</li>
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Card Types */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🃏 卡牌类型</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {/* Tool Cards */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-purple-600">工具牌</h3>
              <div className="space-y-4">
                <div className="p-4 bg-red-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <div className="w-4 h-4 bg-red-500 rounded mr-2"></div>
                    <span className="font-semibold text-red-600">红色工具牌</span>
                  </div>
                  <p className="text-sm text-gray-600">优先级最高，包含数字2-9和1张王牌</p>
                </div>
                
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <div className="w-4 h-4 bg-blue-500 rounded mr-2"></div>
                    <span className="font-semibold text-blue-600">蓝色工具牌</span>
                  </div>
                  <p className="text-sm text-gray-600">优先级中等，包含数字2-9和1张王牌</p>
                </div>
                
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center mb-2">
                    <div className="w-4 h-4 bg-gray-800 rounded mr-2"></div>
                    <span className="font-semibold text-gray-800">黑色工具牌</span>
                  </div>
                  <p className="text-sm text-gray-600">优先级最低，包含数字2-9和1张王牌</p>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg border-2 border-yellow-300">
                  <div className="flex items-center mb-2">
                    <span className="text-2xl mr-2">👑</span>
                    <span className="font-semibold text-yellow-600">王牌特性</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    王牌可以变成2-9中的任意数字，是最灵活的工具牌
                  </p>
                </div>
              </div>
            </div>

            {/* Target Cards */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-orange-600">目标牌</h3>
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-gray-600 mb-3">
                  目标牌显示需要计算得到的数值，根据乘法口诀表生成：
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 text-sm">
                  <div className="p-2 bg-white rounded text-center">4</div>
                  <div className="p-2 bg-white rounded text-center">6</div>
                  <div className="p-2 bg-white rounded text-center">8</div>
                  <div className="p-2 bg-white rounded text-center">9</div>
                  <div className="p-2 bg-white rounded text-center">10</div>
                  <div className="p-2 bg-white rounded text-center">12</div>
                  <div className="p-2 bg-white rounded text-center">...</div>
                  <div className="p-2 bg-white rounded text-center">72</div>
                  <div className="p-2 bg-white rounded text-center">81</div>
                  <div className="p-2 bg-white rounded text-center">...</div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  包含所有2×2到9×9的乘法结果
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Game Modes */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🎯 游戏模式</h2>
          
          <div className="space-y-6">
            {/* Beginner Mode */}
            <div className="p-6 bg-green-50 rounded-lg">
              <div className="flex items-center mb-4">
                <span className="text-3xl mr-3">🎯</span>
                <div>
                  <h3 className="text-xl font-bold text-green-600">入门模式</h3>
                  <p className="text-gray-600">适合数学初学者</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">规则：</h4>
                  <ul className="text-gray-600 space-y-1 text-sm">
                    <li>• 只能使用乘法运算</li>
                    <li>• 必须选择2张工具牌</li>
                    <li>• 无时间限制</li>
                    <li>• 基础得分 × 1.0倍</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">示例：</h4>
                  <div className="p-3 bg-white rounded">
                    <p className="text-sm">选择工具牌：<span className="font-mono bg-gray-100 px-1 rounded">6</span> 和 <span className="font-mono bg-gray-100 px-1 rounded">7</span></p>
                    <p className="text-sm">计算：<span className="font-mono">6 × 7 = 42</span></p>
                    <p className="text-sm">获得目标牌：<span className="font-mono bg-orange-100 px-2 py-1 rounded">42</span></p>
                  </div>
                </div>
              </div>
            </div>

            {/* Classic Mode */}
            <div className="p-6 bg-blue-50 rounded-lg">
              <div className="flex items-center mb-4">
                <span className="text-3xl mr-3">🧠</span>
                <div>
                  <h3 className="text-xl font-bold text-blue-600">经典模式</h3>
                  <p className="text-gray-600">适合小学二年级以上</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">规则：</h4>
                  <ul className="text-gray-600 space-y-1 text-sm">
                    <li>• 可使用四则运算（+、-、×、÷）</li>
                    <li>• 可选择2-3张工具牌</li>
                    <li>• 支持括号改变运算优先级</li>
                    <li>• 基础得分 × 1.2倍</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">示例：</h4>
                  <div className="p-3 bg-white rounded">
                    <p className="text-sm">选择工具牌：<span className="font-mono bg-gray-100 px-1 rounded">2</span>、<span className="font-mono bg-gray-100 px-1 rounded">5</span>、<span className="font-mono bg-gray-100 px-1 rounded">3</span></p>
                    <p className="text-sm">计算：<span className="font-mono">(2 + 5) × 3 = 21</span></p>
                    <p className="text-sm">获得目标牌：<span className="font-mono bg-orange-100 px-2 py-1 rounded">21</span></p>
                  </div>
                </div>
              </div>
            </div>

            {/* Expert Mode */}
            <div className="p-6 bg-purple-50 rounded-lg">
              <div className="flex items-center mb-4">
                <span className="text-3xl mr-3">⚡</span>
                <div>
                  <h3 className="text-xl font-bold text-purple-600">高手模式</h3>
                  <p className="text-gray-600">快速抢答挑战</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">规则：</h4>
                  <ul className="text-gray-600 space-y-1 text-sm">
                    <li>• 5秒时间限制</li>
                    <li>• 可使用四则运算和括号</li>
                    <li>• 可选择2-3张工具牌</li>
                    <li>• 基础得分 × 1.5倍</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2 text-red-600">惩罚机制：</h4>
                  <ul className="text-red-600 space-y-1 text-sm">
                    <li>• 计算错误会失去已获得的目标牌</li>
                    <li>• 超时未答也会触发惩罚</li>
                    <li>• 需要快速而准确的计算</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Scoring System */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🏆 积分系统</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3 text-blue-600">得分计算</h3>
              <div className="space-y-2 text-gray-600">
                <p><strong>基础得分：</strong>获得的目标牌数值总和</p>
                <p><strong>模式加成：</strong></p>
                <ul className="ml-4 space-y-1">
                  <li>• 入门模式：×1.0</li>
                  <li>• 经典模式：×1.2</li>
                  <li>• 高手模式：×1.5</li>
                </ul>
                <p><strong>获胜加成：</strong>总分 ×1.5</p>
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-3 text-green-600">等级系统</h3>
              <div className="space-y-2 text-gray-600">
                <p>每积累500分升级1个等级</p>
                <div className="p-3 bg-gray-50 rounded">
                  <p className="text-sm font-mono">
                    等级 = ⌊总积分 ÷ 500⌋ + 1
                  </p>
                </div>
                <p className="text-sm">例如：2500分 = 等级6</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Game Flow */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">🎮 游戏流程</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">1️⃣</span>
              </div>
              <h3 className="font-semibold mb-2">选择卡牌</h3>
              <p className="text-gray-600 text-sm">
                根据游戏模式选择对应数量的工具牌
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">2️⃣</span>
              </div>
              <h3 className="font-semibold mb-2">构建表达式</h3>
              <p className="text-gray-600 text-sm">
                使用选中的卡牌数字和运算符号
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">3️⃣</span>
              </div>
              <h3 className="font-semibent mb-2">获得目标牌</h3>
              <p className="text-gray-600 text-sm">
                计算结果匹配目标牌即可获得
              </p>
            </div>
          </div>
        </motion.div>

        {/* Tips and Strategies */}
        <motion.div
          {...fadeInUp}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-lg p-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">💡 游戏技巧</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3 text-purple-600">基础策略</h3>
              <ul className="space-y-2 text-gray-600">
                <li>• <strong>优先使用高价值目标牌：</strong>先获得高分目标牌</li>
                <li>• <strong>灵活运用王牌：</strong>王牌是万能工具，合理运用</li>
                <li>• <strong>观察卡牌颜色：</strong>红色优先级最高</li>
                <li>• <strong>计算前先思考：</strong>避免无效的卡牌组合</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-3 text-indigo-600">进阶技巧</h3>
              <ul className="space-y-2 text-gray-600">
                <li>• <strong>括号的妙用：</strong>改变运算优先级获得不同结果</li>
                <li>• <strong>逆向思维：</strong>从目标牌倒推需要的运算</li>
                <li>• <strong>组合优化：</strong>用最少的卡牌获得最多目标牌</li>
                <li>• <strong>时间管理：</strong>高手模式需要快速决策</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}