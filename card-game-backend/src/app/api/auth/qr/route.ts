import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import wechat from '@/lib/wechat'

function cors(res: NextResponse) {
  const origin = process.env.ALLOWED_ORIGINS?.split(',')[0] || 'http://localhost:3000'
  res.headers.set('Access-Control-Allow-Origin', origin)
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return res
}

export async function GET(_req: NextRequest) {
  try {
    const state = wechat.generateState()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 min
    const qrScene = `qr_login_${state}`
    await executeQuery(
      'INSERT INTO wechat_auth_state (state_code, qr_scene_str, expires_at) VALUES (?, ?, ?)',
      [state, qrScene, expiresAt]
    )
    const qrCode = await wechat.generateQRCode(state)
    const res = NextResponse.json({ success: true, state, qrCode })
    return cors(res)
  } catch (err: any) {
    const res = NextResponse.json({ success: false, error: err?.message || 'Failed to generate QR' }, { status: 500 })
    return cors(res)
  }
}

