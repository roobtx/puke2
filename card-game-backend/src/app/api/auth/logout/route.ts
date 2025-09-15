import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'

function cors(res: NextResponse) {
  const origin = process.env.ALLOWED_ORIGINS?.split(',')[0] || 'http://localhost:3000'
  res.headers.set('Access-Control-Allow-Origin', origin)
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return res
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('session_token')?.value
    if (token) {
      await executeQuery('DELETE FROM user_sessions WHERE session_token = ?', [token])
    }
    const res = NextResponse.json({ success: true })
    res.cookies.delete('session_token')
    return cors(res)
  } catch (err: any) {
    return cors(NextResponse.json({ success: false, error: err?.message || 'Failed to logout' }, { status: 500 }))
  }
}

