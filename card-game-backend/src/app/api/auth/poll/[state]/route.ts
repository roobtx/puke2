import { NextRequest, NextResponse } from 'next/server'
import { executeQuery } from '@/lib/database'

function cors(res: NextResponse) {
  const origin = process.env.ALLOWED_ORIGINS?.split(',')[0] || 'http://localhost:3000'
  res.headers.set('Access-Control-Allow-Origin', origin)
  res.headers.set('Access-Control-Allow-Credentials', 'true')
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return res
}

export async function GET(_req: NextRequest, { params }: { params: { state: string } }) {
  try {
    const state = params.state
    const rows = await executeQuery<any[]>(
      'SELECT result_session_token FROM wechat_auth_state WHERE state_code = ? AND expires_at > NOW() LIMIT 1',
      [state]
    )
    if (rows.length > 0 && rows[0].result_session_token) {
      // Optional: could also check if session is still valid
      return cors(NextResponse.json({ success: true, authenticated: true }))
    }
    return cors(NextResponse.json({ success: true, authenticated: false }))
  } catch (err: any) {
    return cors(NextResponse.json({ success: false, error: err?.message || 'Failed to poll' }, { status: 500 }))
  }
}

