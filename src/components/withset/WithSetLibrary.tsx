// WithSetLibrary.tsx — /withset/library. SpinX가 답할 때 근거로 쓰는 자료.
// 주제별로 나누지 않고 최신순 한 줄 목록. 종류(리포트 · 매체 소식)와 "내 시나리오에 연결된 것"으로만 거른다.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUp, Lock, Search } from 'lucide-react'
import { WithSetDock, openDock } from './WithSetDock'
import { WithSetLayout } from './WithSetLayout'
import { useViewer } from './useViewer'
import { visibleReports, visibleNews, linkFinding, linkNews, linksForSource, themeOf, fmtMD, TODAY } from './withsetData'
import { buildBriefing, briefedSourceIds, watchTargets, daysBetween, POLICY } from './briefing'
type Kind = 'all' | 'report' | 'news'
interface Row {
  id: string
  kind: 'report' | 'news'
  date: string
  tag: string
  title: string
  sub: string
  meta: string
  sample?: boolean
  internal?: boolean
  linked: boolean
  briefed: boolean
  isNew: boolean
  search: string
}
export function WithSetLibrary() {
  const navigate = useNavigate()
  const [viewer] = useViewer()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const [mineOnly, setMineOnly] = useState(false)
  const rows = useMemo<Row[]>(() => {
    const mine = watchTargets(viewer).scenarios
    const briefed = briefedSourceIds(buildBriefing(viewer))
    const reports: Row[] = visibleReports(viewer).map(r => {
      const scn = new Set(r.findings.flatMap(f => linksForSource(f.id, viewer).map(l => l.scenarioId)))
      return {
        id: r.id, kind: 'report', date: r.publishedAt, tag: `분석 리포트 · ${r.issue}`, title: r.title, sub: r.subtitle,
        meta: `발견 ${r.findings.length}${scn.size ? ` · 시나리오 ${scn.size}` : r.requiresActual ? ' · 실측 연결 후' : ''}`,
        sample: r.sample, internal: r.audienceLevel === 'internal', linked: r.findings.some(f => mine.some(s => linkFinding(f, s))),
        briefed: briefed.has(r.id), isNew: daysBetween(r.publishedAt, TODAY) <= POLICY.newDays,
        search: [r.title, r.subtitle, r.issue, themeOf(r.theme).name, ...r.findings.map(f => f.title)].join(' ').toLowerCase(),
      }
    })
    const news: Row[] = visibleNews(viewer).map(n => ({
      id: n.id, kind: 'news', date: n.publishedAt, tag: `매체 소식 · ${n.media}`, title: n.title, sub: n.summary,
      meta: `${fmtMD(n.effectiveFrom)}${n.effectiveTo ? `~${fmtMD(n.effectiveTo)}` : ''} 적용`,
      internal: n.audienceLevel === 'internal', linked: mine.some(s => linkNews(n, s)), briefed: briefed.has(n.id),
      isNew: daysBetween(n.publishedAt, TODAY) <= POLICY.newDays, search: `${n.title} ${n.summary} ${n.media}`.toLowerCase(),
    }))
    return [...reports, ...news].sort((a, b) => b.date.localeCompare(a.date))
  }, [viewer])
  const text = q.trim().toLowerCase()
  const shown = rows.filter(r => (kind === 'all' || r.kind === kind) && (!mineOnly || r.linked) && (!text || r.search.includes(text)))
  const count = (k: Kind) => rows.filter(r => k === 'all' || r.kind === k).length
  const ask = () => { if (q.trim()) { openDock(q.trim()); setQ('') } }
  const tabs: { id: Kind; label: string }[] = [{ id: 'all', label: '전체' }, { id: 'report', label: '분석 리포트' }, ...(viewer === 'internal' ? [{ id: 'news' as Kind, label: '매체 소식' }] : [])]
  return (
    <WithSetLayout title="라이브러리 - WithSet">
      <div className="gd-lb">
        <header className="gd-lb-head">
          <h1>라이브러리</h1>
          <p>SpinX가 답할 때 근거로 쓰는 분석 리포트와 매체 소식이에요. 최신순으로 모았어요.</p>
        </header>
        <div className="gd-lb-q">
          <Search size={16} aria-hidden className="gd-lb-q-ic" />
          <label htmlFor="gd-lb-q" className="gd-sr">라이브러리에서 찾거나 SpinX에게 묻기</label>
          <textarea id="gd-lb-q" rows={1} value={q} placeholder="찾거나 물어보세요 · Enter로 SpinX에게"
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }} />
          <button type="button" className="gd-send" aria-label="SpinX에게 묻기" disabled={!q.trim()} onClick={ask}><ArrowUp size={16} strokeWidth={2.2} /></button>
        </div>
        <div className="gd-lb-bar">
          <div className="gd-b-tabs" role="group" aria-label="종류">
            {tabs.map(t => <button key={t.id} type="button" aria-pressed={kind === t.id} onClick={() => setKind(t.id)}>{t.label} <span className="gd-num">{count(t.id)}</span></button>)}
          </div>
          <button type="button" className="gd-lb-chip" aria-pressed={mineOnly} onClick={() => setMineOnly(v => !v)}>내 시나리오와 연결된 것만</button>
          <span className="gd-lb-n gd-num">{shown.length}건</span>
        </div>
        {shown.length ? (
          <ul className="gd-lb-list">
            {shown.map(r => (
              <li key={`${r.kind}-${r.id}`}>
                <button type="button" className="gd-lb-row" onClick={() => navigate(`/withset/library/${r.id}`)}>
                  <time className="gd-num">{fmtMD(r.date)}</time>
                  <span className="gd-lb-body">
                    <span className="gd-lb-tag">{r.tag}</span>
                    <span className="gd-lb-title">
                      {r.title}
                      {r.sample && <span className="gd-sample">예시</span>}
                      {r.internal && <span className="gd-b-flag"><Lock size={9} aria-hidden />임직원</span>}
                      {r.briefed && <span className="gd-b-flag is-in">브리핑에 있음</span>}
                      {r.isNew && !r.briefed && <span className="gd-b-flag">새 소식</span>}
                    </span>
                    <span className="gd-lb-sub">{r.sub}</span>
                  </span>
                  <span className="gd-lb-meta">{r.meta}</span>
                  <ArrowRight size={13} className="gd-arrow" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="gd-lb-empty">조건에 맞는 자료가 없어요. 검색어나 필터를 줄여 보세요.</p>}
      </div>
      <WithSetDock origin={{ type: 'library', id: 'library', label: '라이브러리', path: '/withset/library' }} />
    </WithSetLayout>
  )
}
