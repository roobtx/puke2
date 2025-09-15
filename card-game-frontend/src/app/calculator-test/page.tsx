'use client'

import Calculator from '@/components/Calculator'

export default function CalculatorTestPage() {
  const handleCalculate = (expression: string, result: number) => {
    console.log('Calculator result:', expression, '=', result)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-8">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-center mb-8">计算器测试</h1>
        <Calculator
          onCalculate={handleCalculate}
          selectedCards={[2, 3, 5]}
          gameMode="classic"
          disabled={false}
        />
      </div>
    </div>
  )
}