'use client'

import React from 'react'

type FinalScore = {
  userId?: number
  nickname?: string
  score: number
}

type Props = {
  visible: boolean
  data?: {
    winner?: string
    finalScores?: FinalScore[]
    roomCode?: string
  } | null
  onBackToLobby: () => void
  onClose?: () => void
}

export default function SettlementModal({ visible, data, onBackToLobby, onClose }: Props) {
  if (!visible) return null

  const scores = [...(data?.finalScores || [])].sort((a, b) => (b.score || 0) - (a.score || 0))

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70">
      <div className="w-11/12 max-w-md rounded-xl bg-gradient-to-b from-gray-800 to-gray-900 text-white shadow-2xl p-5">
        <div className="mb-3 text-center">
          <div className="text-lg tracking-wide opacity-80">本局结算</div>
          {data?.roomCode && (
            <div className="text-xs opacity-60 mt-1">房间: {data.roomCode}</div>
          )}
        </div>

        {data?.winner && (
          <div className="mb-4 text-center">
            <span className="inline-block rounded-md bg-yellow-500/20 px-3 py-1 text-yellow-300">
              胜者: {data.winner}
            </span>
          </div>
        )}

        <div className="rounded-lg bg-black/20">
          <div className="grid grid-cols-2 px-4 py-2 text-sm opacity-70">
            <div>玩家</div>
            <div className="text-right">得分</div>
          </div>
          <div className="divide-y divide-white/5">
            {scores.length > 0 ? (
              scores.map((s, idx) => (
                <div key={`${s.userId ?? s.nickname ?? idx}`} className="grid grid-cols-2 px-4 py-2">
                  <div className="truncate">
                    {idx === 0 && <span className="mr-2">🏆</span>}
                    {s.nickname || `玩家${s.userId ?? ''}`}
                  </div>
                  <div className="text-right font-semibold">{s.score}</div>
                </div>
              ))
            ) : (
              <div className="px-4 py-4 text-center text-sm opacity-70">无结算数据</div>
            )}
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            onClick={onBackToLobby}
            className="flex-1 rounded-lg bg-yellow-500 px-4 py-2 font-bold text-black hover:bg-yellow-400"
          >
            返回大厅
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600"
            >
              关闭
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

