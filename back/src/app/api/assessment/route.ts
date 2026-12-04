import { NextResponse } from 'next/server'
import { recommend } from '@/lib/recommend'
export async function POST(req: Request) {
  const { level, skills } = await req.json()
  return NextResponse.json(recommend(level, Array.isArray(skills) ? skills : []))
}
