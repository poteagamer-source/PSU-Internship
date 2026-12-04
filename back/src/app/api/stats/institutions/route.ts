import { NextResponse } from 'next/server'
import { db } from '@/lib/store'
export const GET = () => NextResponse.json(Object.entries(db.inst).map(([institution, years]) => ({ institution, years })))
