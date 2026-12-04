import { NextResponse } from 'next/server'
import { sql } from '@/lib/neon'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (!sql) {
    return NextResponse.json(
      { connected: false, error: 'DATABASE_URL is not configured' },
      { status: 503 },
    )
  }

  try {
    const rows = await sql`select current_database() as database, now() as server_time`
    return NextResponse.json({ connected: true, ...rows[0] })
  } catch {
    return NextResponse.json(
      { connected: false, error: 'Could not connect to the database' },
      { status: 503 },
    )
  }
}
