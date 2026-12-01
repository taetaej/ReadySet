// briefing.ts — 홈 브리핑 엔진. 지켜보기로 지정한 대상만 읽어서, 오늘 판단이 필요한 카드를 고른다.
// 순서: 지정 대상 → 오늘 신호 → 같은 원인은 1장으로 묶기 → 3~5장 (Slot당 상한 · 유형당 상한)
import type { Link, Scenario, Viewer } from './withsetTypes'
import {
  TODAY, fmtMD, isActive, linkFinding, linkNews, visibleReports, visibleNews, visibleScenarios, findingLinks, slotAllowed,
  findScenario, findSlot, reportOf,
} from './withsetData'
import {
  PEOPLE, SCENARIO_META, WATCHES, ASSUMPTIONS, RETROSPECTIVES, TASKS, CAMPAIGN_REQUEST, findCampaign,
  type Person, type Campaign,
} from './briefingData'
// ─────────────────────────────────────────────
// 정책 — 아직 정해지지 않은 값은 여기서만 바꾼다
// ─────────────────────────────────────────────
export const POLICY = {
  /** 외부 사용자가 Internal 시나리오를 지켜볼 수 있는가 (미정 → 막아 둠) */
  externalMayWatchInternal: false,
  /** 시나리오 없이 캠페인만 단독으로 지켜볼 수 있는가 (미정 → 허용) */
  campaignOnlyWatch: true,
  /** 집행이 끝난 시나리오는 종료일이 지나면 브리핑에서 빠진다 (미정 → 다음 날 자동 해제) */
  releaseAfterEndDays: 0,
  /** 오늘 카드 수 */
  minCards: 3,
  maxCards: 5,
  /** 한 Slot이 브리핑을 독차지하지 않도록 */
  cardsPerSlot: 3,
  /** 유형별 상한 (예측 회고는 하루 1장) */
  cardsPerKind: { find: 2, promo: 1, check: 1, review: 1 } as Record<CardKind, number>,
  /** 새 리포트 · 소식으로 보는 기간 */
  newDays: 14,
  /** 근거 리포트가 오래됐다고 보는 기준 */
  staleDays: 90,
  /** 시나리오 점검 — 시작까지 남은 기간 */
  checkWithinDays: 35,
  /** 맵에서 "이번 주 새 연결"로 보는 기간 */
  newLinkDays: 7,
}
export const BRIEF_AT = '09:12'
export type CardKind = 'find' | 'promo' | 'check' | 'review'
export type Chart =
  | { type: 'vs'; metric: string; rows: { label: string; value: number; solid: boolean }[] }
  | { type: 'cal'; from: string; to: string; lanes: { label: string; start: string; end: string; promo?: boolean }[] }
  | { type: 'age'; rows: { label: string; text: string; ratio: number; stale: boolean }[] }
  | { type: 'pr'; metric: string; rows: { label: string; text: string; ratio: number; solid: boolean }[] }
export interface Story { before: string; ref: string; after: string }
export interface BriefCard {
  id: string
  kind: CardKind
  slotIds: string[]
  scenarioIds: string[]
  reportId?: string
  findingId?: string
  tag: string
  meta: string
  flag?: string
  side?: string
  title: string
  /** 제목 아래 한 줄 — 어떤 시나리오 · 캠페인 얘기인지 */
  sub: string
  chart: Chart
  sx: string
  actionLabel: string
  ask: string
  /** 입력창 아래 추천 요청 칩 */
  chip: string
  src?: string
  story: Story
}
export interface BriefTask {
  id: string
  at: string
  name: string
  cond: string
  state: 'done' | 'planned' | 'wait'
  result: string
  /** 오늘 할 일 — 무엇을 할지 */
  todo?: string
  plan?: string
  /** 결과가 이어지는 카드 */
  cardId?: string
}
export interface Briefing {
  person: Person
  summary: string
  hello: string
  cards: BriefCard[]
  stories: Story[]
  hasRest: boolean
  restLine: string
  watchingScenarios: number
  tasks: BriefTask[]
  /** 브리핑 문장 끝에 붙는 맡겨 둔 일 한 문장 */
  taskStory: string
  /** 맡겨 둔 일 목록 위 한 줄 */
  taskSummary: string
}
// ─────────────────────────────────────────────
// 작은 도구
// ─────────────────────────────────────────────
const DAY = 86_400_000
const ms = (d: string) => new Date(`${d}T00:00:00`).getTime()
export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY)
const batchim = (w: string) => { const c = w.trim().charCodeAt(w.trim().length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 }
const eunNeun = (w: string) => (batchim(w) ? '은' : '는')
const gwa = (w: string) => (batchim(w) ? '과' : '와')
const iGa = (w: string) => (batchim(w) ? '이' : '가')
const ageText = (days: number) => (days <= 0 ? '오늘' : days === 1 ? '어제' : days < 30 ? `${days}일` : `${Math.round(days / 30)}개월`)
const whenText = (date: string) => { const d = daysBetween(date, TODAY); return d <= 0 ? '오늘' : d === 1 ? '어제' : `${fmtMD(date)}에` }
// ─────────────────────────────────────────────
// 지켜보기 정책 — 설정 가능한 범위
// ─────────────────────────────────────────────
const hasSlot = (p: Person, slotId: string) => p.slots === 'all' || p.slots.includes(slotId)
/** 권한 있는 광고주 Slot의 Internal · Shared 시나리오, 또는 본인이 만든 Private 시나리오 */
export function canWatchScenario(s: Scenario, p: Person): boolean {
  if (!hasSlot(p, s.slotId)) return false
  const m = SCENARIO_META[s.id] ?? { visibility: 'shared' as const, ownerId: '' }
  if (m.visibility === 'private') return m.ownerId === p.id
  if (m.visibility === 'internal') return p.viewer === 'internal' || POLICY.externalMayWatchInternal
  return true
}
export const canWatchCampaign = (c: Campaign, p: Person) => hasSlot(p, c.slotId) && POLICY.campaignOnlyWatch
const releasedAt = (s: Scenario) => ms(s.end) + POLICY.releaseAfterEndDays * DAY < ms(TODAY)
export function watchTargets(viewer: Viewer) {
  const p = PEOPLE[viewer]
  const mine = WATCHES.filter(w => w.userId === p.id)
  const scenarios: Scenario[] = []
  const paused: Scenario[] = []
  mine.filter(w => w.kind === 'scenario').forEach(w => {
    const s = findScenario(w.refId)
    if (!s || releasedAt(s)) return
    if (canWatchScenario(s, p) && slotAllowed(s.slotId, viewer)) scenarios.push(s)
    else paused.push(s)
  })
  const campaigns = mine.filter(w => w.kind === 'campaign').map(w => findCampaign(w.refId)).filter((c): c is Campaign => !!c && canWatchCampaign(c, p))
  return { person: p, scenarios, paused, campaigns }
}
/** 캠페인 확인 요청 — 아직 지켜보지 않는 후보만, 권한 있는 광고주 안에서 */
export function campaignRequest(viewer: Viewer) {
  const p = PEOPLE[viewer]
  if (!hasSlot(p, CAMPAIGN_REQUEST.slotId)) return null
  const watched = new Set(WATCHES.filter(w => w.userId === p.id && w.kind === 'campaign').map(w => w.refId))
  const candidates = CAMPAIGN_REQUEST.candidateIds.map(findCampaign).filter((c): c is Campaign => !!c && !watched.has(c.id))
  if (candidates.length < 1) return null
  return { query: CAMPAIGN_REQUEST.query, advertiser: findSlot(CAMPAIGN_REQUEST.slotId)?.advertiser ?? '', candidates }
}
// ─────────────────────────────────────────────
// 후보 카드 만들기
// ─────────────────────────────────────────────
const slotName = (s: Scenario) => findSlot(s.slotId)?.advertiser ?? ''
const listTarget = (names: string[]) => (names.length === 1 ? names[0] : `${names[0]} 외 ${names.length - 1}개`)
const scenarioLine = (s: Scenario) => `${s.name} · ${fmtMD(s.start)}~${fmtMD(s.end)} · ${s.budgetChange === 'increase' ? '증액 ' : '총예산 '}${s.budget}억`
function findCards(viewer: Viewer, watched: Scenario[]): BriefCard[] {
  const out: BriefCard[] = []
  visibleReports(viewer).filter(r => daysBetween(r.publishedAt, TODAY) <= POLICY.newDays).forEach(r => r.findings.forEach(f => {
    // 시나리오 예상값과 리포트 결과가 갈라지는 시나리오만 — 같은 발견은 시나리오가 여럿이어도 1장
    const hit = watched.filter(s => linkFinding(f, s) && ASSUMPTIONS[`${f.id}|${s.id}`])
    if (!hit.length) return
    const a = ASSUMPTIONS[`${f.id}|${hit[0].id}`]
    out.push({
      id: `c-${f.id}`, kind: 'find', slotIds: [...new Set(hit.map(s => s.slotId))], scenarioIds: hit.map(s => s.id), reportId: r.id, findingId: f.id,
      tag: '새 분석', meta: `${r.series} ${r.issue} · ${fmtMD(r.publishedAt)}`, flag: r.audienceLevel === 'internal' ? '임직원' : viewer === 'external' ? '공개' : undefined,
      title: a.title, sub: scenarioLine(hit[0]) + (hit.length > 1 ? ` 외 ${hit.length - 1}개` : ''),
      chart: { type: 'vs', metric: a.metric, rows: [{ label: '배분안 예상', value: a.assumed, solid: false }, { label: '리포트 결과', value: a.found, solid: true }] },
      sx: a.sx, actionLabel: '시나리오에 대입', ask: a.ask, chip: `${a.refLabel} 대입`,
      story: { before: `${whenText(r.publishedAt)} 올라온 `, ref: a.refLabel, after: `${iGa(a.refLabel)} ${listTarget(hit.map(s => s.name))}${gwa(listTarget(hit.map(s => s.name)))} 달라요. ${a.metric}${iGa(a.metric)} ${Math.abs(a.assumed)}% ${a.assumed < 0 ? '내려간다고' : '오른다고'} 계산했는데 리포트에서는 ${Math.abs(a.found)}% ${a.found < 0 ? '내렸어요' : '올랐어요'}.` },
    })
  }))
  return out
}
function promoCards(viewer: Viewer, watched: Scenario[]): BriefCard[] {
  if (viewer !== 'internal') return [] // 매체 소식은 임직원만
  const out: (BriefCard & { score: number; from: string })[] = []
  visibleNews(viewer).filter(n => daysBetween(n.publishedAt, TODAY) <= POLICY.newDays).forEach(n => {
    const hit = watched.filter(s => linkNews(n, s))
    if (!hit.length) return
    // 소식이 적용되는 구간과 실제로 겹치는 시나리오가 많을수록 먼저
    const to = n.effectiveTo ?? new Date(ms(n.effectiveFrom) + 30 * DAY).toISOString().slice(0, 10)
    const inWindow = hit.filter(s => ms(s.start) <= ms(to) && ms(n.effectiveFrom) <= ms(s.end))
    if (!inWindow.length) return
    const share = (s: Scenario) => s.mediaMix.find(m => m.media === n.media)?.share ?? 0
    const amount = (s: Scenario) => Math.round(s.budget * share(s)) / 100
    const top = [...inWindow].sort((a, b) => amount(b) - amount(a))[0]
    const minShare = Math.min(...inWindow.map(share))
    const short = n.title.replace(/^[^,]+,\s*/, '')
    const ref = `${n.media} ${short}`
    out.push({
      id: `c-${n.id}`, kind: 'promo', slotIds: [...new Set(inWindow.map(s => s.slotId))], scenarioIds: inWindow.map(s => s.id),
      tag: '매체 소식', meta: `${n.media} · ${fmtMD(n.publishedAt)}`, flag: n.audienceLevel === 'internal' ? '임직원' : undefined,
      title: `${short}, 지켜보는 시나리오 ${inWindow.length}개와 기간이 겹쳐요`,
      sub: `${fmtMD(n.effectiveFrom)}~${fmtMD(to)} 적용 · ${n.summary}`,
      chart: { type: 'cal', from: n.effectiveFrom, to, lanes: [{ label: short, start: n.effectiveFrom, end: to, promo: true }, ...inWindow.slice(0, 3).map(s => ({ label: `${s.name} · ${n.media} ${share(s)}%`, start: s.start, end: s.end }))] },
      sx: `${inWindow.length}개 시나리오 모두 ${n.media} 비중이 ${minShare}% 이상이에요. ${top.name}에 ${n.media} ${amount(top)}억이 잡혀 있어 가장 먼저 반영해 볼 만해요. 적용 조건은 매체 담당자 확인이 필요해요.`,
      actionLabel: '반영한 초안 보기', ask: `${ref} 소식을 ${top.name}에 반영한 시나리오 초안 만들어줘`, chip: '프로모션 반영 초안',
      story: { before: '', ref, after: `${eunNeun(ref)} 지켜보는 시나리오 ${inWindow.length}개와 적용 기간(${fmtMD(n.effectiveFrom)}~${fmtMD(to)})이 겹쳐요. 그중 ${n.media} ${amount(top)}억이 잡힌 ${top.name}${iGa(top.name)} 가장 커요.` },
      score: inWindow.length * 10 + (n.audienceLevel === 'internal' ? 1 : 0), from: n.effectiveFrom,
    })
  })
  return out.sort((a, b) => b.score - a.score || a.from.localeCompare(b.from))
}
function checkCards(viewer: Viewer, watched: Scenario[]): BriefCard[] {
  const out: (BriefCard & { stale: number })[] = []
  const reports = visibleReports(viewer)
  watched.forEach(s => {
    const left = daysBetween(TODAY, s.start)
    if (left < 0 || left > POLICY.checkWithinDays) return
    const evidence = reports.filter(r => r.findings.some(f => linkFinding(f, s)))
      .map(r => ({ r, age: daysBetween(r.publishedAt, TODAY) })).sort((a, b) => b.age - a.age)
    const stale = evidence.filter(e => e.age > POLICY.staleDays)
    if (!stale.length) return
    const fresh = evidence.filter(e => e.age <= POLICY.staleDays).slice(-1)
    const rows = [...stale.slice(0, 2), ...fresh]
    const evidenceIds = new Set(evidence.map(e => e.r.id))
    const oldest = stale[0]
    const newer = reports.find(r => r.theme === oldest.r.theme && !evidenceIds.has(r.id) && daysBetween(r.publishedAt, TODAY) <= POLICY.newDays)
    out.push({
      id: `c-check-${s.id}`, kind: 'check', slotIds: [s.slotId], scenarioIds: [s.id],
      tag: '시나리오 점검', meta: `${slotName(s)} · ${s.name}`, side: `${fmtMD(s.start)} 시작`,
      title: `시작까지 ${left}일, 근거 리포트 ${stale.length}건이 석 달을 넘었어요`,
      sub: `${s.name} · ${fmtMD(s.start)}~${fmtMD(s.end)} · 총예산 ${s.budget}억 · 근거 리포트 ${evidence.length}건`,
      chart: { type: 'age', rows: rows.map(e => ({ label: e.r.subtitle, text: ageText(e.age), ratio: Math.max(0.06, Math.min(1, e.age / 180)), stale: e.age > POLICY.staleDays })) },
      sx: `가장 오래된 근거는 ${ageText(oldest.age)} 전 리포트(${oldest.r.subtitle})예요. ${newer ? `같은 주제의 새 리포트(${newer.subtitle}, ${fmtMD(newer.publishedAt)})로 바꿔도 결론이 같은지 볼게요.` : '최신 리포트로 바꿔도 결론이 같은지 볼게요.'}`,
      actionLabel: '근거 다시 확인', ask: `${s.name} 근거를 최신 리포트로 바꿔서 다시 확인해줘`, chip: '근거 다시 확인',
      story: { before: '', ref: s.name, after: `${eunNeun(s.name)} ${fmtMD(s.start)}에 시작하는데 근거 리포트 ${stale.length}건이 석 달을 넘었어요.` },
      stale: stale.length,
    })
  })
  return out.sort((a, b) => b.stale - a.stale)
}
function reviewCards(campaigns: Campaign[]): BriefCard[] {
  return RETROSPECTIVES.flatMap(rt => {
    const c = campaigns.find(x => x.id === rt.campaignId)
    if (!c) return []
    const diff = Math.round(((rt.actual - rt.predicted) / rt.predicted) * 100)
    const max = Math.max(rt.predicted, rt.actual)
    const lower = diff < 0
    const day = daysBetween(c.start, rt.asOf) + 1
    return [{
      id: `c-review-${c.id}`, kind: 'review' as const, slotIds: [c.slotId], scenarioIds: [],
      tag: '예측 회고', meta: `${c.name} · ${c.media}`, flag: '실측',
      title: `${rt.metric}이 예측(${rt.predicted.toFixed(2)}%)보다 ${Math.abs(diff)}% ${lower ? '낮은' : '높은'} ${rt.actual.toFixed(2)}%예요`,
      sub: `집행 ${day}일차 · 집행액 ${c.spend}억 · ${c.media}`,
      chart: { type: 'pr' as const, metric: rt.metric, rows: [{ label: '예측', text: `${rt.predicted.toFixed(2)}%`, ratio: rt.predicted / max * 0.97, solid: false }, { label: '실측', text: `${rt.actual.toFixed(2)}%`, ratio: rt.actual / max * 0.97, solid: true }] },
      sx: rt.sx, actionLabel: '예상값 기준 만들기', ask: rt.ask, chip: `${rt.metric} 예상값 기준 만들기`, src: `${rt.source} · ${fmtMD(rt.asOf)} 기준`,
      story: { before: '', ref: c.name, after: ` 캠페인은 집행 ${day}일차에 ${rt.metric}이 예측보다 ${Math.abs(diff)}% ${lower ? '낮아요' : '높아요'}.` },
    }]
  })
}
const KIND_ORDER: CardKind[] = ['find', 'promo', 'check', 'review']
/** 유형별 상한과 Slot당 상한을 지키며 3~5장 고르기 */
function select(cands: BriefCard[]): BriefCard[] {
  const picked: BriefCard[] = []
  const slotCount: Record<string, number> = {}
  const kindCount: Record<string, number> = {}
  for (const k of KIND_ORDER) {
    for (const c of cands.filter(x => x.kind === k)) {
      if (picked.length >= POLICY.maxCards) break
      if ((kindCount[k] ?? 0) >= POLICY.cardsPerKind[k]) break
      if (c.slotIds.some(s => (slotCount[s] ?? 0) >= POLICY.cardsPerSlot)) continue
      picked.push(c)
      kindCount[k] = (kindCount[k] ?? 0) + 1
      c.slotIds.forEach(s => { slotCount[s] = (slotCount[s] ?? 0) + 1 })
    }
  }
  return picked
}
// ─────────────────────────────────────────────
// 브리핑
// ─────────────────────────────────────────────
export function buildBriefing(viewer: Viewer): Briefing {
  const { person, scenarios, campaigns } = watchTargets(viewer)
  const cards = select([...findCards(viewer, scenarios), ...promoCards(viewer, scenarios), ...checkCards(viewer, scenarios), ...reviewCards(campaigns)])
  // 읽은 것 — 지켜보는 시나리오에 닿는 새 리포트 · 소식
  const readReports = visibleReports(viewer).filter(r => daysBetween(r.publishedAt, TODAY) <= POLICY.newDays && r.findings.some(f => scenarios.some(s => linkFinding(f, s)))).length
  const readNews = viewer === 'internal' ? visibleNews(viewer).filter(n => daysBetween(n.publishedAt, TODAY) <= POLICY.newDays && scenarios.some(s => linkNews(n, s))).length : 0
  const summary = viewer === 'internal'
    ? `새 리포트 ${readReports}건과 매체 소식 ${readNews}건을 지켜보는 시나리오에 맞춰 읽었어요`
    : `새로 공개된 리포트 ${readReports}건을 지켜보는 시나리오에 맞춰 읽었어요`
  const carded = new Set(cards.flatMap(c => c.scenarioIds))
  const cardedCamp = new Set(cards.filter(c => c.kind === 'review').map(c => c.id.replace('c-review-', '')))
  const restS = scenarios.filter(s => !carded.has(s.id)).length
  const restC = campaigns.filter(c => !cardedCamp.has(c.id)).length
  const rest = [restS > 0 && `시나리오 ${restS}개`, restC > 0 && `캠페인 ${restC}건`].filter(Boolean).join(' · ')
  const restLine = rest ? `나머지 ${rest}${eunNeun(rest)} 평소와 같아요` : ''
  const find = cards.find(c => c.kind === 'find'), review = cards.find(c => c.kind === 'review')
  const soon = scenarios.filter(s => { const d = daysBetween(TODAY, s.start); return d >= 0 && d <= POLICY.checkWithinDays }).length
  const tasks: BriefTask[] = TASKS.filter(t => !t.internalOnly || viewer === 'internal').map(t => {
    const base = { id: t.id, at: t.at, name: t.name, cond: t.cond }
    if (t.kind === 'alert') {
      const n = cards.filter(c => c.kind === 'find').length
      return { ...base, state: 'done' as const, result: n ? `${n}건 맞음` : '맞는 것 없음', cardId: find?.id }
    }
    if (t.kind === 'retro') return { ...base, state: 'done' as const, result: review ? '1건 벗어남' : '예측과 비슷해요', cardId: review?.id }
    if (t.kind === 'check') return { ...base, state: 'planned' as const, result: '예정', todo: `${t.plan} · 대상 ${soon}개`, plan: t.plan }
    return { ...base, state: 'wait' as const, result: '대기' }
  })
  const done = tasks.filter(t => t.state === 'done').length
  const planned = tasks.filter(t => t.state === 'planned')
  const taskStory = `맡겨 주신 일은 ${done}건을 마쳤고${planned.length ? `, ${planned.map(t => `${t.at}에 ${t.plan}`).join(' · ')}` : ''}.`
  const taskSummary = `오늘 ${done}건을 마쳤고${planned.length ? ` ${planned.length}건이 남았어요` : ''}.`
  return {
    person, summary, hello: `좋은 아침이에요, ${person.name}님`, cards,
    stories: cards.slice(0, 2).map(c => c.story),
    hasRest: !!restLine, restLine, watchingScenarios: scenarios.length, tasks, taskStory, taskSummary,
  }
}
export const taskCount = (viewer: Viewer) => TASKS.filter(t => !t.internalOnly || viewer === 'internal').length
// ─────────────────────────────────────────────
// 인사이트 맵 도우미
// ─────────────────────────────────────────────
/** 맵에 보일 시나리오. 내 시나리오 = 지켜보는 것, 전체 = 권한 있는 광고주의 진행 중인 것 */
export function mapScenarioIds(viewer: Viewer, scope: 'mine' | 'all'): Set<string> {
  const base = scope === 'mine' ? watchTargets(viewer).scenarios : visibleScenarios(viewer).filter(isActive)
  return new Set(base.map(s => s.id))
}
export const isNewLink = (l: Link) => daysBetween(reportOf(l.sourceId).publishedAt, TODAY) <= POLICY.newLinkDays
export function countNewLinks(viewer: Viewer, scope: 'mine' | 'all') {
  const ids = mapScenarioIds(viewer, scope)
  return findingLinks(viewer).filter(l => ids.has(l.scenarioId) && isNewLink(l)).length
}
/** 오늘 브리핑에 나온 리포트 · 발견 · 시나리오 */
export function todayIds(b: Briefing): Set<string> {
  const ids = new Set<string>()
  b.cards.forEach(c => { if (c.reportId) ids.add(c.reportId); if (c.findingId) ids.add(c.findingId); c.scenarioIds.forEach(s => ids.add(s)) })
  return ids
}
/** 브리핑에 나온 리포트 · 소식 id (WithSet 전체 영역의 "브리핑에 있음" 표시용) */
export function briefedSourceIds(b: Briefing): Set<string> {
  const ids = new Set<string>()
  b.cards.forEach(c => { if (c.reportId) ids.add(c.reportId); if (c.kind === 'promo') ids.add(c.id.replace('c-', '')) })
  return ids
}
