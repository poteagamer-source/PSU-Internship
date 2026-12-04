import { useState } from 'react'
export default function Cookie() {
  const [open, setOpen] = useState(true)
  if (!open) return null
  return <div className="cookie">เราใช้คุกกี้เพื่อเพิ่มประสิทธิภาพและประสบการณ์ที่ดีในการใช้งาน <button onClick={() => setOpen(false)}>ยอมรับ</button><button onClick={() => setOpen(false)}>ไม่ยอมรับ</button></div>
}
