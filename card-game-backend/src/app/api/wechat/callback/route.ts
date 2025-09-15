import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'
import wechat from '@/lib/wechat'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    if (!code || !state) {
      return NextResponse.json({ success: false, error: 'Missing code or state' }, { status: 400 })
    }

    const states = await executeQuery<any[]>(
      'SELECT * FROM wechat_auth_state WHERE state_code = ? AND expires_at > NOW() AND is_used = FALSE',
      [state]
    )
    if (states.length === 0) {
      return NextResponse.json({ success: false, error: 'Invalid or expired state' }, { status: 400 })
    }

    await executeQuery('UPDATE wechat_auth_state SET is_used = TRUE WHERE state_code = ?', [state])

    const tokenData = await wechat.getAccessToken(code)
    const userInfo = await wechat.getUserInfo(tokenData.access_token, tokenData.openid)

    // Map user fields
    const openid = userInfo.openid as string
    const unionid = (userInfo.unionid || null) as string | null
    const nickname = (userInfo.nickname || '微信用户') as string
    const avatar = (userInfo.headimgurl || null) as string | null
    const gender = typeof userInfo.sex === 'number' ? userInfo.sex : null
    const city = (userInfo.city || null) as string | null
    const province = (userInfo.province || null) as string | null
    const country = (userInfo.country || null) as string | null
    const language = (userInfo.language || null) as string | null

    // Find or create user by wechat_openid
    const existing = await executeQuery<any[]>(
      'SELECT * FROM users WHERE wechat_openid = ? LIMIT 1',
      [openid]
    )

    let userId: number
    if (existing.length > 0) {
      userId = existing[0].id
      await executeQuery('UPDATE users SET last_login_at = CURRENT_TIMESTAMP, nickname = COALESCE(nickname, ?), avatar_url = COALESCE(avatar_url, ?), wechat_unionid = COALESCE(wechat_unionid, ?), city = COALESCE(city, ?), province = COALESCE(province, ?), country = COALESCE(country, ?), language = COALESCE(language, ?), gender = COALESCE(gender, ?) WHERE id = ?',
        [nickname, avatar, unionid, city, province, country, language, gender, userId])
    } else {
      // Generate a username based on openid
      const genUsername = `wx_${openid.slice(-12)}`
      await executeQuery(
        `INSERT INTO users (username, nickname, wechat_openid, wechat_unionid, avatar_url, gender, city, province, country, language, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [genUsername, nickname, openid, unionid, avatar, gender, city, province, country, language]
      )
      const rows = await executeQuery<any[]>('SELECT id FROM users WHERE wechat_openid = ? LIMIT 1', [openid])
      userId = rows[0].id
    }

    // Create session
    const sessionToken = wechat.generateSessionToken()
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await executeQuery('INSERT INTO user_sessions (user_id, session_token, expires_at) VALUES (?, ?, ?)', [userId, sessionToken, expires])

    // Store session token back to state for QR polling flows
    await executeQuery('UPDATE wechat_auth_state SET result_session_token = ? WHERE state_code = ?', [sessionToken, state])

    const res = NextResponse.redirect((process.env.FRONTEND_URL || 'http://localhost:3000') + '/profile')
    res.cookies.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    })
    return res
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Authentication failed' }, { status: 500 })
  }
}

