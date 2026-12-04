import { POSITIONS, SKILLS } from '@/data/catalog'
// คะแนน = สัดส่วนทักษะที่ผู้ประเมินเลือกตรงกับทักษะที่ตำแหน่งต้องการ (กรองตามระดับการศึกษา)
export function recommend(level: string, picked: number[]) {
  return POSITIONS.filter(p => (p.levels as string[]).includes(level))
    .map(p => ({ name: p.name, dept: p.dept, score: Math.round((p.skills.filter(i => picked.includes(i)).length / p.skills.length) * 100), skills: p.skills.map(i => SKILLS[i]) }))
    .sort((a, b) => b.score - a.score).slice(0, 3)
}
