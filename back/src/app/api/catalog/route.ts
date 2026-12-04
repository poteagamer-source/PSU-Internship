import { NextResponse } from 'next/server'
import { POSITIONS, SKILLS } from '@/data/catalog'
import { db } from '@/lib/store'
export const GET = () => NextResponse.json({ skills: SKILLS, positions: POSITIONS, institutions: db.institutions, depts: db.depts, maxRanks: db.settings.maxRanks, fileMaxMB: db.settings.fileMaxMB, applicationOpens: db.settings.applicationOpens, applicationCloses: db.settings.applicationCloses, round1Opens: db.settings.round1Opens, round1Closes: db.settings.round1Closes, round2Opens: db.settings.round2Opens, round2Closes: db.settings.round2Closes, earliestStart: db.settings.earliestStart, latestEnd: db.settings.latestEnd })
