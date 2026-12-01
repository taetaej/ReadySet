// WithSetHome.tsx — /withset. SpinX가 먼저 챙기는 브리핑.
// 개인 영역(지켜보기로 지정한 것만): 인사 · 브리핑 문장 · 입력창 · 확인 요청 · 오늘 살펴볼 것 · 맡겨 둔 일
// WithSet 전체 영역(audienceLevel만 적용): 인사이트 맵 · 새 분석 리포트 · 매체 소식
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { WithSetLayout } from './WithSetLayout'
import { InsightMap } from './InsightMap'
import { BriefChart } from './BriefCharts'
import { SpinXOrb } from '../spinx/SpinXOrb'
import { useViewer } from './useViewer'
import { createSession } from './withsetSessions'
import { visibleReports, visibleNews, fmtMD } from './withsetData'
import { buildBriefing, campaignRequest, mapScenarioIds, countNewLinks, isNewLink, todayIds, briefedSourceIds, BRIEF_AT, type BriefCard } from './briefing'
const CAMPAIGN_CHIP = { label: '캠페인 지켜보기 맡기기', ask: '캠페인 지켜봐줘: ' }
export function WithSetHome() {
  const [viewer] = useViewer()
  const navigate = useNavigate()
  const brief = useMemo(() => buildBriefing(viewer), [viewer])
  const request = useMemo(() => campaignRequest(viewer), [viewer])
  const [later, setLater] = useState<Set<string>>(new Set())
  const [flash, setFlash] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [input, setInput] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [scope, setScope] = useState<'mine' | 'all'>('mine')
  const ref = useRef<HTMLTextAreaElement>(null)
  const timers = useRef<number[]>([])
  const cards = brief.cards.filter(c => !later.has(c.id))
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const focus = () => ref.current?.focus()
    window.addEventListener('withset:focus', focus)
    return () => { window.removeEventListener('withset:focus', focus); timers.current.forEach(clearTimeout) }
  }, [])
  const say = (msg: string) => {
    setToast(msg)
    timers.current.push(window.setTimeout(() => setToast(''), 2600))
  }
  const go = (id?: string) => {
    const el = id ? document.getElementById(id) : null
    if (!el) { say('이미 나중으로 미뤘어요'); return }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    setFlash(id!)
    timers.current.push(window.setTimeout(() => setFlash(f => (f === id ? null : f)), 1600))
  }
  const start = (q: string, from = 'home') => {
    const question = q.trim()
    if (!question) { ref.current?.focus(); return }
    const id = createSession(question, viewer, { type: 'home', id: from, label: '홈 브리핑', path: '/withset' })
    navigate(`/withset/chat/${id}`, { state: { fresh: true } })
  }
  const fill = (q: string) => { setInput(q); ref.current?.focus() }
  const chips = [...cards.slice(0, 2).map(c => ({ label: c.chip, ask: c.ask })), CAMPAIGN_CHIP]
  // 소식 · 리포트 (WithSet 전체)
  const reports = [...visibleReports(viewer)].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3)
  const news = [...visibleNews(viewer)].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3)
  const briefed = useMemo(() => briefedSourceIds(brief), [brief])
  const mapIds = useMemo(() => mapScenarioIds(viewer, scope), [viewer, scope])
  const mapToday = useMemo(() => todayIds(brief), [brief])
  const newLinks = useMemo(() => countNewLinks(viewer, scope), [viewer, scope])
  const stories = cards.slice(0, 2).map(c => c.story)
  return (
    <WithSetLayout title="WithSet - ReadySet">
      <div className="gd-b">
        {/* 1. 인사 · 브리핑 · 입력 */}
        <section className="gd-b-hello" aria-labelledby="gd-b-hi">
          <div className="gd-b-hero">
            <SpinXOrb size={240} eyes flame interactive motion={input.trim() ? 'hover' : 'idle'} title="SpinX" />
          </div>
          <div className="gd-b-who">
            <SpinXOrb size={18} eyes flame motion="idle" title="" />
            <span><b>SpinX</b> · {brief.summary} · <span className="gd-num">{BRIEF_AT}</span></span>
          </div>
          <h1 id="gd-b-hi" className="gd-b-h1">{brief.hello}</h1>
          <p className="gd-b-story">
            {stories.map((s, i) => (
              <span key={s.ref}>
                {i > 0 && ' '}{s.before}
                <button type="button" className="gd-b-ref" onClick={() => go(cards[i].id)}>{s.ref}</button>
                {s.after}
              </span>
            ))}
            {' '}{brief.taskStory}
            {brief.hasRest && <>{' '}<span className="gd-b-rest">나머지 시나리오와 캠페인은 평소와 같아요.</span></>}
            {!stories.length && !brief.hasRest && <span className="gd-b-rest">오늘은 따로 챙길 게 없어요.</span>}
          </p>
          <div className="gd-b-ask">
            <form className="gd-b-composer" onSubmit={e => { e.preventDefault(); start(input) }}>
              <label htmlFor="gd-b-input" className="gd-sr">SpinX에게 요청</label>
              <textarea id="gd-b-input" ref={ref} rows={2} value={input} placeholder="SpinX에게 무엇이든 맡겨 주세요"
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); start(input) } }} />
              <div className="gd-b-composer-row">
                <div className="gd-b-opts">
                  <button type="button" className="gd-b-pill" onClick={() => navigate('/withset/tasks')}>지켜보는 시나리오 {brief.watchingScenarios}개</button>
                  <button type="button" className="gd-b-pill" onClick={() => say('리포트와 파일 첨부는 곧 열려요')}>＋ 리포트 · 파일</button>
                </div>
                <button type="submit" className="gd-send" aria-label="보내기" disabled={!input.trim()}><ArrowUp size={16} strokeWidth={2.2} /></button>
              </div>
            </form>
            <div className="gd-b-chips" aria-label="추천 요청">
              {chips.map(c => <button key={c.label} type="button" onClick={() => fill(c.ask)}>{c.label}</button>)}
            </div>
          </div>
        </section>
        {/* 2. SpinX가 답을 기다리는 것 — 한 건 */}
        {request && !dismissed && (
          <section className="gd-b-confirm" aria-labelledby="gd-b-link-h">
            <div className="gd-b-confirm-top">
              <SpinXOrb size={14} eyes flame motion="static" title="" />
              <h3 id="gd-b-link-h">‘{request.scenario.name}’과 대조할 캠페인을 골라 주세요</h3>
            </div>
            <p className="gd-b-confirm-d">
              ‘{request.query}’ 지켜봐 달라고 하셨죠. {request.advertiser} 광고계정에서 집행 중인 캠페인 {request.candidates.length}건을 찾았어요. 예측과 실측을 매일 비교하려면 어느 캠페인이 이 시나리오인지 알려 주세요.
            </p>
            <p className="gd-b-confirm-sc"><b>{request.scenario.name}</b><span>{request.scenarioLine}</span></p>
            <div className="gd-b-cands">
              {request.candidates.map(c => {
                const done = picked === c.id
                return (
                  <button key={c.id} type="button" className={`gd-b-cand ${done ? 'is-done' : ''}`} aria-disabled={!!picked && !done}
                    onClick={() => { if (!picked) setPicked(c.id) }}>
                    <span>
                      <b>{c.name}</b>
                      <small>{c.media} · {fmtMD(c.start)}~{fmtMD(c.end)} · 총예산 {c.budget}억 · 집행 {c.spend}억</small>
                      {c.sameBudget && <small className="gd-b-cand-hint">시나리오와 총예산이 같아요</small>}
                    </span>
                    <span className="gd-b-pick">{done ? '연결했어요' : '이 캠페인이에요'}</span>
                  </button>
                )
              })}
              {!picked && <button type="button" className="gd-b-btn is-ghost" onClick={() => { setDismissed(true); say('알겠어요. 캠페인 이름을 다시 알려 주세요') }}>둘 다 아니에요</button>}
            </div>
            {picked && <p className="gd-b-ok" role="status">연결했어요. 매일 아침 예측과 실측을 비교해서, 차이가 크면 브리핑에 올릴게요.</p>}
          </section>
        )}
        {/* 3~4. 오늘 살펴볼 것 · 맡겨 둔 일 — 넓은 화면에서는 나란히 */}
        <div className="gd-b-main">
          <section aria-labelledby="gd-b-today">
            <div className="gd-b-head">
              <h2 id="gd-b-today">오늘 살펴볼 것<span className="gd-b-count gd-num">{cards.length}</span></h2>
            </div>
            {cards.length > 0 ? (
              <div className="gd-b-cards">
                {cards.map(c => <Card key={c.id} c={c} flash={flash === c.id}
                  onLater={() => { setLater(s => new Set(s).add(c.id)); say('내일 아침에 다시 보여드릴게요') }}
                  onRun={() => start(c.ask, c.id)} />)}
              </div>
            ) : <p className="gd-b-empty">오늘 살펴볼 것을 모두 확인했어요.</p>}
            <div className="gd-b-quiet">
              <span>{brief.restLine || '지켜보는 대상이 모두 위 카드에 있어요'}</span>
              <button type="button" className="gd-b-link" onClick={() => navigate('/withset/tasks')}>지켜보는 목록 →</button>
            </div>
          </section>
          <section aria-labelledby="gd-b-tasks-h" className="gd-b-side">
            <div className="gd-b-head">
              <h2 id="gd-b-tasks-h">맡겨 둔 일</h2>
              <button type="button" className="gd-b-link" onClick={() => navigate('/withset/tasks')}>관리 →</button>
            </div>
            <p className="gd-b-task-sum">{brief.taskSummary}</p>
          <ol className="gd-b-tasks">
              {brief.tasks.map(t => (
                <li key={t.id}>
                  <time className="gd-num">{t.at}</time>
                  <div>
                    <span className="gd-b-task-t">{t.name}</span><span className="gd-b-task-s">{t.cond}</span>
                    {t.todo && <span className="gd-b-task-todo">{t.todo}</span>}
                  </div>
                  {t.state !== 'done' || !t.cardId
                    ? <span className={`gd-b-res ${t.state === 'done' ? '' : 'is-wait'}`}>{t.result}</span>
                    : <button type="button" className="gd-b-res" onClick={() => go(t.cardId)}>{t.result}</button>}
                </li>
              ))}
            </ol>
          </section>
        </div>
        {/* 5. WithSet 전체 */}
        <div className="gd-b-zone" role="separator">WithSet 전체</div>
        <section aria-labelledby="gd-b-map-h" className="gd-b-mapsec">
          <div className="gd-b-head">
            <h2 id="gd-b-map-h">인사이트 맵</h2>
            <button type="button" className="gd-b-link" onClick={() => navigate('/withset/library')}>라이브러리에서 크게 보기 →</button>
          </div>
          <div className="gd-b-imap">
            <div className="gd-b-imap-top">
              <p>리포트 · 발견 · 시나리오가 이어진 모습이에요 · 이번 주 새 연결 <b className="gd-num">{newLinks}</b></p>
              <div className="gd-b-tabs" role="group" aria-label="맵 범위">
                <button type="button" aria-pressed={scope === 'mine'} onClick={() => setScope('mine')}>내 시나리오</button>
                <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>전체</button>
              </div>
            </div>
            <InsightMap variant="home" viewer={viewer} scenarioIds={mapIds} isNewLink={isNewLink} todayIds={mapToday} />
          </div>
        </section>
        <section className={`gd-b-commons ${viewer === 'internal' ? '' : 'is-single'}`} aria-label="WithSet 전체 소식">
          <div>
            <div className="gd-b-head"><h2>새 분석 리포트</h2><button type="button" className="gd-b-link" onClick={() => navigate('/withset/library')}>라이브러리 →</button></div>
            <ul className="gd-b-feed">
              {reports.map(r => (
                <li key={r.id}>
                  <button type="button" onClick={() => navigate(`/withset/library/${r.id}`)}>
                    <time className="gd-num">{fmtMD(r.publishedAt)}</time>
                    <span className="gd-b-ft">{r.title}{r.sample && <span className="gd-sample">예시</span>}</span>
                    {briefed.has(r.id) ? <span className="gd-b-flag is-in">브리핑에 있음</span> : r.audienceLevel === 'internal' && <span className="gd-b-flag">임직원</span>}
                    <span className="gd-b-fm">발견 {r.findings.length}건</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {viewer === 'internal' && (
            <div>
              <div className="gd-b-head"><h2>매체 소식</h2><button type="button" className="gd-b-link" onClick={() => navigate('/withset/library')}>전체 →</button></div>
              <ul className="gd-b-feed">
                {news.map(n => (
                  <li key={n.id}>
                    <button type="button" onClick={() => navigate(`/withset/library/${n.id}`)}>
                      <time className="gd-num">{fmtMD(n.publishedAt)}</time>
                      <span className="gd-b-ft">{n.title}</span>
                      {briefed.has(n.id) && <span className="gd-b-flag is-in">브리핑에 있음</span>}
                      <span className="gd-b-fm">{n.effectiveTo ? `${fmtMD(n.effectiveFrom)} ~ ${fmtMD(n.effectiveTo)}` : `${fmtMD(n.effectiveFrom)}부터`}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <p className="gd-b-foot">프로토타입 · 수치와 캠페인명은 예시 데이터예요.</p>
      </div>
      {toast && <div className="gd-b-toast" role="status">{toast}</div>}
    </WithSetLayout>
  )
}
function Card({ c, flash, onLater, onRun }: { c: BriefCard; flash: boolean; onLater: () => void; onRun: () => void }) {
  return (
    <article id={c.id} className={`gd-bc ${flash ? 'is-flash' : ''}`}>
      <div className="gd-bc-k">
        <span><b>{c.tag}</b>{c.meta}</span>
        {c.side ? <span className="gd-num">{c.side}</span> : c.flag && <span className="gd-b-flag">{c.flag}</span>}
      </div>
      <div className="gd-bc-h"><h3>{c.title}</h3><p className="gd-bc-sub">{c.sub}</p></div>
      <BriefChart chart={c.chart} />
      <p className="gd-bc-sx"><SpinXOrb size={14} eyes flame motion="static" title="" /><span><strong>SpinX</strong> {c.sx}</span></p>
      <div className="gd-bc-acts">
        {c.src && <span className="gd-bc-src gd-num">{c.src}</span>}
        <button type="button" className="gd-b-btn is-ghost" onClick={onLater}>나중에</button>
        <button type="button" className="gd-b-btn" onClick={onRun}>{c.actionLabel}</button>
      </div>
    </article>
  )
}
