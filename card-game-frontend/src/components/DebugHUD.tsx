'use client'

import React, { useEffect, useMemo, useState } from 'react'
import type { GameState, GamePlayer, ToolCard, TargetCard } from '@/types/multiplayer'

type Props = { gameState?: GameState | null }

export default function DebugHUD({ gameState }: Props) {
  const isDev = typeof process !== 'undefined' ? process.env.NODE_ENV !== 'production' : true
  const [now, setNow] = useState<number>(Date.now())

  useEffect(() => {
    if (!isDev) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [isDev])

  if (!isDev || !gameState) return null

  const players = gameState.players || []
  const toolsOnTable = (gameState.toolsOnTable || []) as ToolCard[]
  const targetsOnTable = (gameState.targetsOnTable || []) as TargetCard[]

  const timeLeft = useMemo(() => {
    if (!gameState.roundStartTime || !gameState.timeLimit) return undefined
    const end = gameState.roundStartTime + gameState.timeLimit * 1000
    const remainMs = Math.max(0, end - now)
    return Math.ceil(remainMs / 1000)
  }, [gameState.roundStartTime, gameState.timeLimit, now])

  const playerSummaries = players.map((p: GamePlayer) => {
    const raw = (p as any).handCards
    const hand = Array.isArray(raw) ? raw : raw ? Object.values(raw) : []
    return { id: p.userId, name: p.nickname, handCount: hand?.length || 0 }
  })

  return (
    <div style={{ position: 'fixed', top: 8, left: 8, zIndex: 9999, pointerEvents: 'none' }}>
      <div style={{ background: 'rgba(0,0,0,0.6)', color: '#fff', padding: 8, borderRadius: 6, fontSize: 12, lineHeight: 1.4, minWidth: 260 }}>
        <div><b>Debug HUD</b>（dev only）</div>
        <div>Room: {gameState.roomCode} | Round: {gameState.currentRound ?? 0}</div>
        <div>CurrentPlayerId: {gameState.currentPlayerId ?? '-'}</div>
        <div>TimeLimit: {gameState.timeLimit ?? '-'} s | TimeLeft: {timeLeft ?? '-' } s</div>
        <div>Targets: {targetsOnTable.length} | ToolsOnTable: {toolsOnTable.length}</div>
        <div>Players:</div>
        <div>
          {playerSummaries.map(p => (
            <div key={p.id}>- {p.name} (id:{p.id}) hand: {p.handCount}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

