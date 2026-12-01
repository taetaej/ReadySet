// briefingData.ts — 홈 브리핑용 목업 데이터 (지켜보기 · 캠페인 · 맡겨 둔 일 · 예측 회고)
// 브리핑 대상은 사용자가 "지켜보기"로 지정한 시나리오와 캠페인뿐이다. 지정 가능 범위 정책은 briefing.ts의 canWatch*에 있다.
// 시나리오의 수치(예상 성과 · 평균 단가)는 BudgetOpt 2.0 · Reach Caster 모델이 낸 "예측"이다. 분석 리포트는 이 예측을 고치거나 반박하지 않고, 시나리오 조건에 해당하는 근거로만 붙는다.
import type { Viewer } from './withsetTypes'
import { EXTERNAL_SLOTS } from './withsetData'
export interface Person {
  id: string
  name: string
  viewer: Viewer
  /** 광고주(Slot) 권한. 'all'이면 모든 Slot */
  slots: 'all' | string[]
}
export const PEOPLE: Record<Viewer, Person> = {
  internal: { id: 'u-jia', name: '지아', viewer: 'internal', slots: 'all' },
  external: { id: 'u-minji', name: '민지', viewer: 'external', slots: EXTERNAL_SLOTS },
}
/** Slot의 시나리오 가시성. Private은 만든 사람만 본다 */
export type ScenarioVisibility = 'internal' | 'shared' | 'private'
export interface ScenarioMeta { visibility: ScenarioVisibility; ownerId: string }
export const SCENARIO_META: Record<string, ScenarioMeta> = {
  'S-201': { visibility: 'shared', ownerId: 'u-sora' },
  'S-202': { visibility: 'shared', ownerId: 'u-sora' },
  'S-203': { visibility: 'internal', ownerId: 'u-hyun' },
  'S-204': { visibility: 'shared', ownerId: 'u-hyun' },
  'S-205': { visibility: 'internal', ownerId: 'u-sora' },
  'S-206': { visibility: 'internal', ownerId: 'u-jia' },
  'S-207': { visibility: 'internal', ownerId: 'u-hyun' },
  'S-208': { visibility: 'private', ownerId: 'u-jia' },
  'S-209': { visibility: 'private', ownerId: 'u-hyun' },
  'S-210': { visibility: 'shared', ownerId: 'u-sora' },
  'S-211': { visibility: 'internal', ownerId: 'u-sora' },
  'S-212': { visibility: 'shared', ownerId: 'u-sora' },
  'S-213': { visibility: 'shared', ownerId: 'u-jia' },
  'S-214': { visibility: 'shared', ownerId: 'u-sora' },
}
/** 광고계정에서 집행 중인 캠페인 (실측은 BRIDGE에서 조회) */
export interface Campaign {
  id: string
  slotId: string
  name: string
  media: string
  start: string
  end: string
  /** 캠페인에 설정된 총예산 (억 원) */
  budget: number
  /** 기준일까지 집행액 (억 원) */
  spend: number
}
export const CAMPAIGNS: Campaign[] = [
  { id: 'C-301', slotId: 'SLT001', name: '갤럭시 S25 연말', media: '메타 · 구글', start: '2026-10-20', end: '2026-12-20', budget: 6, spend: 1.8 },
  { id: 'C-302', slotId: 'SLT001', name: '갤럭시 Z 사전예약', media: '네이버 GFA', start: '2026-10-20', end: '2026-11-30', budget: 2, spend: 1.1 },
  { id: 'C-303', slotId: 'SLT002', name: '올레드 연말 유튜브', media: '유튜브', start: '2026-11-01', end: '2026-12-31', budget: 5, spend: 0.9 },
  { id: 'C-304', slotId: 'SLT003', name: '아이오닉 6 4분기 검색', media: '구글', start: '2026-10-01', end: '2026-12-31', budget: 12, spend: 4.8 },
  // 확인 요청 후보 — 사용자가 "S25 연말 Reels"로 요청해, 광고계정에서 찾은 집행 중 캠페인
  { id: 'C-310', slotId: 'SLT001', name: 'S25_연말_Reels_증액', media: '메타', start: '2026-10-28', end: '2026-12-31', budget: 1.2, spend: 0.35 },
  { id: 'C-311', slotId: 'SLT001', name: 'S25_연말_Reels_기본', media: '메타', start: '2026-10-28', end: '2026-12-31', budget: 0.4, spend: 0.12 },
]
export const findCampaign = (id: string) => CAMPAIGNS.find(c => c.id === id)
/** 예측(시나리오)과 실측(캠페인)을 대조하도록 사용자가 확인해 연결한 쌍 */
export const CAMPAIGN_LINKS: Record<string, string> = { 'C-301': 'S-214' }
/** 지켜보기 설정. 사용자 한 명당 시나리오 · 캠페인 */
export interface WatchEntry { userId: string; kind: 'scenario' | 'campaign'; refId: string }
export const WATCHES: WatchEntry[] = [
  // 지아 (임직원)
  { userId: 'u-jia', kind: 'scenario', refId: 'S-201' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-203' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-204' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-206' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-208' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-210' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-212' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-213' },
  { userId: 'u-jia', kind: 'scenario', refId: 'S-214' },
  // 가시성이 Private으로 바뀌어 조건을 벗어난 건 — 자동으로 일시정지된다
  { userId: 'u-jia', kind: 'scenario', refId: 'S-209' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-301' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-302' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-303' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-304' },
  // 민지 (외부, 삼성전자)
  { userId: 'u-minji', kind: 'scenario', refId: 'S-201' },
  { userId: 'u-minji', kind: 'scenario', refId: 'S-212' },
  { userId: 'u-minji', kind: 'scenario', refId: 'S-213' },
  { userId: 'u-minji', kind: 'scenario', refId: 'S-214' },
  { userId: 'u-minji', kind: 'campaign', refId: 'C-301' },
  { userId: 'u-minji', kind: 'campaign', refId: 'C-302' },
]
/** SpinX 확인 요청 — "S25 연말 Reels 지켜봐줘"로 맡긴 시나리오와 대조할 캠페인이 어느 것인지 묻는다 */
export const CAMPAIGN_REQUEST = { query: 'S25 연말 Reels', scenarioId: 'S-213', candidateIds: ['C-310', 'C-311'] }
/** 리포트 발견을 카드로 올릴 때 쓰는 짧은 이름과 요청 문장 (없으면 리포트 · 발견 제목을 그대로 쓴다) */
export interface FindingNote { refLabel: string; title: string }
export const FINDING_NOTES: Record<string, FindingNote> = {
  'WR-001-F3': { refLabel: '연휴 증액 분석', title: '컴퓨터 · IT 업종은 장기 연휴에 증액하면 클릭 단가가 올랐어요' },
}
/** 예측 회고 — 시나리오(예측)와 연결된 캠페인(실측)의 차이. 운영 모니터링이 아니라 다음 시나리오에 반영할 회고 재료로만 쓴다. 하루 최대 1장 */
export interface Retrospective {
  campaignId: string
  scenarioId: string
  /** 누적 KPI (만) — 예측은 시나리오의 주차별 예상 누적, 실측은 BRIDGE 집계 */
  kpi: string
  predicted: number
  actual: number
  /** 평균 단가 (원) */
  cpcPredicted: number
  cpcActual: number
  asOf: string
  source: string
}
export const RETROSPECTIVES: Retrospective[] = [
  { campaignId: 'C-301', scenarioId: 'S-214', kpi: '클릭', predicted: 18.0, actual: 14.6, cpcPredicted: 1000, cpcActual: 1230, asOf: '2026-11-03', source: 'BRIDGE' },
]
/** 맡겨 둔 일 — 채팅으로 맡긴 정기 작업(Workflow 실행 건). 오늘 한 일과 오늘 할 일을 함께 보여 준다 */
export interface TaskDef {
  id: string
  at: string
  name: string
  cond: string
  kind: 'alert' | 'retro' | 'check' | 'promo'
  /** done = 오늘 이미 실행 · planned = 오늘 뒤에 실행 · wait = 다른 날 실행 */
  status: 'done' | 'planned' | 'wait'
  /** 오늘 할 일일 때 SpinX가 하는 일 (한 구절) */
  plan?: string
  internalOnly?: boolean
}
export const TASKS: TaskDef[] = [
  { id: 'T-1', at: '08:00', name: '새 리포트 알림', cond: '매일 · 지켜보는 시나리오 조건에 해당할 때', kind: 'alert', status: 'done' },
  { id: 'T-2', at: '09:00', name: '예측 대비 실측 비교', cond: '매일 · 연결한 시나리오와 캠페인', kind: 'retro', status: 'done' },
  { id: 'T-3', at: '14:00', name: '근거 리포트 점검', cond: '매일 · 시작이 가까운 시나리오', kind: 'check', status: 'planned', plan: '시작이 가까운 시나리오의 근거 리포트 날짜를 다시 볼게요' },
  { id: 'T-4', at: '12/1', name: '다음 달 매체 프로모션', cond: '매월 1일 · 시나리오와 겹치는 것만', kind: 'promo', status: 'wait', internalOnly: true },
]
