import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'

function withCors(res: NextResponse) {
  const origin = process.env.ALLOWED_ORIGINS?.split(',')[0] || 'http://localhost:3000'
  res.headers.set('Access-Control-Allow-Origin', origin)
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return res
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('session_token')?.value
    if (!token) {
      return withCors(NextResponse.json({ success: true, authenticated: false }))
    }
    const rows = await executeQuery<any[]>(
      `SELECT s.*, u.* FROM user_sessions s JOIN users u ON s.user_id = u.id
       WHERE s.session_token = ? AND s.expires_at > NOW() LIMIT 1`,
      [token]
    )
    if (rows.length === 0) {
      const res = NextResponse.json({ success: true, authenticated: false })
      res.cookies.delete('session_token')
      return withCors(res)
    }
    const u = rows[0]
    return withCors(NextResponse.json({
      success: true,
      authenticated: true,
      user: {
        id: u.id,
        username: u.username,
        nickname: u.nickname,
        avatar_url: u.avatar_url,
        city: u.city,
        province: u.province,
        country: u.country
      }
    }))
  } catch (err: any) {
    return withCors(NextResponse.json({ success: false, error: err?.message || 'Failed to check auth status' }, { status: 500 }))
  }
}

