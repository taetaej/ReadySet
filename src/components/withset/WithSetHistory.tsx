// WithSetHistory.tsx — 대화 기록. 레일에서 뺀 최근 대화를 채팅 화면 머리에서 연다.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History } from 'lucide-react'
import { useSessions, relDay } from './withsetSessions'
export function WithSetHistory({ currentId }: { currentId: string }) {
  const sessions = useSessions()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', out)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('pointerdown', out); window.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="gd-hist" ref={box}>
      <button type="button" className="gd-hist-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(o => !o)}>
        <History size={13} aria-hidden />대화 기록
      </button>
      {open && (
        <ul className="gd-hist-pop" aria-label="최근 대화">
          {sessions.slice(0, 20).map(s => (
            <li key={s.id}>
              <button type="button" className={`gd-hist-row ${s.id === currentId ? 'is-active' : ''}`} onClick={() => { setOpen(false); navigate(`/withset/chat/${s.id}`) }}>
                <span className="gd-hist-t">{s.title}</span>
                <span className="gd-hist-d">{relDay(s.updatedAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
