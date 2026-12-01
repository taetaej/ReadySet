// briefingData.ts — 홈 브리핑용 목업 데이터 (지켜보기 · 캠페인 · 맡겨 둔 일 · 예측 회고)
// 브리핑 대상은 사용자가 "지켜보기"로 지정한 시나리오와 캠페인뿐이다. 지정 가능 범위 정책은 briefing.ts의 canWatch*에 있다.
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
}
export interface Campaign {
  id: string
  slotId: string
  name: string
  media: string
  start: string
  /** 집행액 (억 원) */
  spend: number
}
export const CAMPAIGNS: Campaign[] = [
  { id: 'C-301', slotId: 'SLT001', name: '갤럭시 S25 연말', media: '메타', start: '2026-10-28', spend: 2.4 },
  { id: 'C-302', slotId: 'SLT001', name: '갤럭시 Z 사전예약', media: '네이버 GFA', start: '2026-10-20', spend: 1.1 },
  { id: 'C-303', slotId: 'SLT002', name: '올레드 연말 유튜브', media: '유튜브', start: '2026-11-01', spend: 3.2 },
  { id: 'C-304', slotId: 'SLT003', name: '아이오닉 6 4분기 검색', media: '구글', start: '2026-10-01', spend: 4.8 },
  // 확인 요청 후보 — 사용자가 "S25 연말 Reels"로 요청한 캠페인
  { id: 'C-310', slotId: 'SLT001', name: 'S25_연말_Reels_증액', media: '메타', start: '2026-11-18', spend: 1.2 },
  { id: 'C-311', slotId: 'SLT001', name: 'S25_연말_Reels_기본', media: '메타', start: '2026-11-18', spend: 0.4 },
]
export const findCampaign = (id: string) => CAMPAIGNS.find(c => c.id === id)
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
  // 가시성이 Private으로 바뀌어 조건을 벗어난 건 — 자동으로 일시정지된다
  { userId: 'u-jia', kind: 'scenario', refId: 'S-209' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-301' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-302' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-303' },
  { userId: 'u-jia', kind: 'campaign', refId: 'C-304' },
  // 민지 (외부, 삼성전자)
  { userId: 'u-minji', kind: 'scenario', refId: 'S-201' },
  { userId: 'u-minji', kind: 'scenario', refId: 'S-212' },
  { userId: 'u-minji', kind: 'campaign', refId: 'C-301' },
  { userId: 'u-minji', kind: 'campaign', refId: 'C-302' },
]
/** SpinX 확인 요청 — 캠페인명으로 요청했을 때, 해당 광고주의 광고계정에서 찾은 후보 */
export const CAMPAIGN_REQUEST = { query: 'S25 연말 Reels', slotId: 'SLT001', candidateIds: ['C-310', 'C-311'] }
/** 시나리오의 예상값 vs 새 리포트 결과. 둘이 갈라질 때만 브리핑 카드가 된다 (키: 발견|시나리오) */
export interface Assumption {
  title: string
  metric: string
  assumed: number
  found: number
  /** 카드에 붙는 짧은 이름 */
  refLabel: string
  sx: string
  ask: string
}
export const ASSUMPTIONS: Record<string, Assumption> = {
  'WR-001-F3|S-201': {
    title: '컴퓨터 · IT 업종은 장기 연휴에 증액하면 클릭 단가가 올랐어요', metric: 'CPC', assumed: -8, found: 11, refLabel: '연휴 증액 분석',
    sx: '배분안은 CPC가 8% 내려간다고 계산해 예상 클릭을 52만으로 잡았어요. 리포트대로 11% 오르면 약 43만으로 17% 줄어요. 증액 전에 클릭 단가 상한부터 정하길 권해요.',
    ask: '연휴 증액 분석을 갤럭시 2027 추석 프로모션 배분안에 대입해서 고쳐줘',
  },
}
/** 예측 회고 — 실측은 예측을 돌아보는 용도로만 쓴다. 하루 최대 1장 */
export interface Retrospective {
  campaignId: string
  metric: string
  predicted: number
  actual: number
  asOf: string
  source: string
  sx: string
  ask: string
}
export const RETROSPECTIVES: Retrospective[] = [
  {
    campaignId: 'C-301', metric: 'CTR', predicted: 1.45, actual: 1.12, asOf: '2026-11-03', source: 'BRIDGE',
    sx: '같은 소재를 3주 넘게 쓰는 시나리오는 CTR 예상값을 15% 정도 낮춰 잡길 권해요. 지켜보는 시나리오에 반영할 기준으로 정리해 드릴게요.',
    ask: '소재 3주 이상 시나리오의 CTR 예상값을 낮추는 기준을 정리해줘',
  },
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
  { id: 'T-1', at: '08:00', name: '새 리포트 알림', cond: '매일 · 지켜보는 시나리오와 맞을 때', kind: 'alert', status: 'done' },
  { id: 'T-2', at: '09:00', name: '주간 예측 회고', cond: '매주 수 · 지켜보는 캠페인', kind: 'retro', status: 'done' },
  { id: 'T-3', at: '14:00', name: '근거 리포트 점검', cond: '매일 · 시작이 가까운 시나리오', kind: 'check', status: 'planned', plan: '시작이 가까운 시나리오의 근거 리포트 날짜를 다시 볼게요' },
  { id: 'T-4', at: '12/1', name: '다음 달 매체 프로모션', cond: '매월 1일 · 시나리오와 겹치는 것만', kind: 'promo', status: 'wait', internalOnly: true },
]
