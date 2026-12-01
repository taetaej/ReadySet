// WithSetLayout.tsx — WithSet 공통 셸. GNB + 세로 아이콘 레일(홈 · 라이브러리 · 결과물 · 맡겨 둔 일 · 워크플로우 · 스킬 · 도구) + 작업 영역.
// 대화 기록은 레일에서 빼고 채팅 화면 머리(WithSetHistory)에서 연다.
import React, { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Library, Workflow, Plug, Plus, FileText, Sparkles, Clock } from 'lucide-react'
import { GlobalNavBar } from '../layout/GlobalNavBar'
import { getDarkMode, setDarkMode, toggleDarkMode } from '../../utils/theme'
import { useViewer } from './useViewer'
import { taskCount } from './briefing'
import './withset.css'
const NAV = [
  { to: '/withset', label: '홈', icon: Home, end: true },
  { to: '/withset/library', label: '라이브러리', icon: Library, end: false },
  { to: '/withset/artifacts', label: '결과물', icon: FileText, end: false },
  { to: '/withset/tasks', label: '맡겨 둔 일', icon: Clock, end: false, badge: true },
  { to: '/withset/flow', label: '워크플로우', icon: Workflow, end: false, staff: true },
  { to: '/withset/skills', label: '스킬', icon: Sparkles, end: false, staff: true },
  { to: '/withset/tools', label: '도구', icon: Plug, end: false, staff: true },
]
export function WithSetLayout({ children, title, bleed = false }: { children: React.ReactNode; title: string; bleed?: boolean }) {
  const [isDarkMode, setIsDarkMode] = useState(getDarkMode())
  const [viewer, setViewer] = useViewer()
  const navigate = useNavigate()
  useEffect(() => { setDarkMode(isDarkMode) }, [isDarkMode])
  useEffect(() => { document.title = title }, [title])
  return (
    <div className="workspace workspace--withset">
      <GlobalNavBar isDarkMode={isDarkMode} onToggleDarkMode={() => setIsDarkMode(toggleDarkMode())} />
      <div className="gd-shell">
        <aside className="gd-rail" aria-label="WithSet 메뉴">
          <button type="button" className="gd-rail-new" aria-label="새 대화" title="새 대화 (⌘K)"
            onClick={() => { navigate('/withset'); setTimeout(() => window.dispatchEvent(new Event('withset:focus')), 60) }}>
            <Plus size={18} aria-hidden />
          </button>
          <nav className="gd-rail-nav">
            {NAV.filter(n => !n.staff || viewer === 'internal').map(n => <RailLink key={n.to} {...n} count={n.badge ? taskCount(viewer) : 0} />)}
          </nav>
        </aside>
        <main className={`gd ${bleed ? 'is-bleed' : ''}`}>
          {/* 프로토타입 전용 — 권한별 노출 차이 확인용 */}
          <div className="gd-proto" role="group" aria-label="보기 권한 (프로토타입)">
            <span className="gd-proto-note">권한 시뮬레이션</span>
            <div className="gd-segment">
              <button type="button" aria-pressed={viewer === 'internal'} onClick={() => setViewer('internal')}>임직원</button>
              <button type="button" aria-pressed={viewer === 'external'} onClick={() => setViewer('external')}>외부</button>
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
function RailLink({ to, label, icon: Icon, end, count }: { to: string; label: string; icon: typeof Home; end: boolean; count: number }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `gd-rail-item ${isActive ? 'is-active' : ''}`}>
      <span className="gd-rail-ic">
        <Icon size={20} strokeWidth={1.7} aria-hidden />
        {count > 0 && <span className="gd-rail-badge" aria-label={`${count}건`}>{count}</span>}
      </span>
      <span className="gd-rail-lb">{label}</span>
    </NavLink>
  )
}
