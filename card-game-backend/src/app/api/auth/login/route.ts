import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import wechat from '@/lib/wechat'

export async function GET(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || ''
    const state = wechat.generateState()
    const authUrl = wechat.isWeChatBrowser(ua)
      ? wechat.generateWeChatInAppAuthUrl(state)
      : wechat.generateAuthUrl(state)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    await executeQuery('INSERT INTO wechat_auth_state (state_code, qr_scene_str, expires_at) VALUES (?, ?, ?)', [state, 'direct_login', expiresAt])
    return NextResponse.redirect(authUrl)
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed to initiate login' }, { status: 500 })
  }
}

