// Ad Curator 결과 화면 순수 함수 (화면 규칙을 컴포넌트 밖에서 확인할 수 있게 분리)
import { PURPOSE_ORDER, type ACPurpose } from './types'
import type { ACAltCard, ACFitBoundary, ACFitShape, ACResultItem, ACPromotion, ACResultFilters } from './resultTypes'

/** 막대 높이 = 축 점수 단순 합 (5.2) */
export function sumScore(item: ACResultItem): number {
  return Object.values(item.axisScores).reduce((a, b) => a + b, 0)
}

/** 차트 순서: Best Fit만, 점수 합 내림차순(= 목록 순위), 같으면 목록 순위 오름차순 (5.3, V17) */
export function sortForChart(items: ACResultItem[]): ACResultItem[] {
  return items
    .filter(i => i.group === 'best')
    .slice()
    .sort((a, b) => sumScore(b) - sumScore(a) || a.rank - b.rank)
}

/** 목록 순서: 그룹 내 종합 적합도 순위 (6.2) */
export function sortByRank(items: ACResultItem[]): ACResultItem[] {
  return items.slice().sort((a, b) => a.rank - b.rank)
}

/**
 * 축별 `상위 N%` (5.3 임시식, 15.1 Q6)
 * Best Fit 안에서 축 점수 내림차순 순위 r(동점은 같은 순위), 전체 n → ceil(r / n × 100), 1~100
 */
export function topPercent(item: ACResultItem, axisId: string, bestItems: ACResultItem[]): number {
  const score = item.axisScores[axisId] ?? 0
  const n = bestItems.length
  if (n === 0) return 100
  const r = 1 + bestItems.filter(o => (o.axisScores[axisId] ?? 0) > score).length
  return Math.min(100, Math.max(1, Math.ceil((r / n) * 100)))
}

const toDay = (ymd: string) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86400000)

/** 두 기간이 겹치는 일수 (양 끝 포함). 겹치지 않으면 0 */
export function overlapDays(aStart: string, aEnd: string, bStart: string, bEnd: string): number {
  const s = Math.max(toDay(aStart), toDay(bStart))
  const e = Math.min(toDay(aEnd), toDay(bEnd))
  return e >= s ? e - s + 1 : 0
}

/**
 * 표시할 프로모션 1개 (6.5, V10)
 * 캠페인 기간과 1일 이상 겹치는 것 중 겹친 날이 가장 많은 것, 같으면 시작일이 빠른 것.
 * 프로모션 미포함 큐레이션이면 항상 null.
 */
export function pickPromotion(
  item: ACResultItem,
  campaignStart: string,
  campaignEnd: string,
  promotionIncluded: boolean
): ACPromotion | null {
  if (!promotionIncluded) return null
  let best: ACPromotion | null = null
  let bestDays = 0
  for (const p of item.promotions) {
    const d = overlapDays(p.startDate, p.endDate, campaignStart, campaignEnd)
    if (d < 1) continue
    if (d > bestDays || (d === bestDays && best && p.startDate < best.startDate)) {
      best = p
      bestDays = d
    }
  }
  return best
}

/** 검색어 정규화: 앞뒤 공백 트리밍, 대소문자 무시. 공백만이면 '' (검색 미적용) */
export function normalizeSearch(q: string): string {
  return q.trim().toLowerCase()
}

/**
 * 검색·필터 (6.6, 6.7, V6, V7)
 * 검색: 매체명 + 상품명 + 상품 설명, 부분 일치. 매체 프로모션은 포함·미포함 OR, 검색과는 AND.
 */
export function filterItems(
  items: ACResultItem[],
  filters: ACResultFilters,
  hasPromotion: (item: ACResultItem) => boolean
): ACResultItem[] {
  const q = normalizeSearch(filters.search)
  return items.filter(item => {
    if (q) {
      const hay = `${item.mediaName} ${item.productName} ${item.description}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    if (filters.promo.length > 0 && !filters.promo.includes(hasPromotion(item) ? 'included' : 'excluded')) return false
    return true
  })
}

/** 필터 배지 숫자 = 선택한 옵션 수 */
export function filterBadgeCount(filters: ACResultFilters): number {
  return filters.promo.length
}

/** 검색 또는 필터가 하나라도 적용 중인지 */
export function isFilterActive(filters: ACResultFilters): boolean {
  return normalizeSearch(filters.search) !== '' || filterBadgeCount(filters) > 0
}

/** 목적 정렬: 선택 순서와 무관하게 인지 → 조회 → 트래픽 → 전환 */
export function sortPurposes(purposes: ACPurpose[]): ACPurpose[] {
  return PURPOSE_ORDER.filter(p => purposes.includes(p))
}

/** 순위 2자리 표기 (01~) */
export function formatRank(rank: number): string {
  return String(rank).padStart(2, '0')
}


// ---------- Curation Highlights 카드 선정 (화면정의서 4.3, V16) ----------
/** 종합 적합도가 높은 순 (같으면 목록 순위) */
const byFit = (a: ACResultItem, b: ACResultItem) => sumScore(b) - sumScore(a) || a.rank - b.rank
/** New Try 후보 비율: 집행 건수를 아는 상품 중 하위 30% (15.1 Q21) */
export const AC_NEW_TRY_RATIO = 0.3
/** 가장 약한 축의 `상위 N%` (값이 작을수록 약점이 없음) */
function weakestTopPercent(item: ACResultItem, best: ACResultItem[]): number {
  const ids = Object.keys(item.axisScores)
  return Math.max(...ids.map(id => topPercent(item, id, best)))
}
/**
 * Curation Highlights 카드 3장(All-Rounder → Industry Favorite → New Try)을 Best Fit 안에서만 고름 (4.3).
 * 세 카드 모두 목록 1위와 다른 상품이고, 서로도 겹치지 않음. 집행 건수 `모름`(null)은 0건으로 보지 않음
 */
export function selectAltCards(items: ACResultItem[]): ACAltCard[] {
  const best = items.filter(i => i.group === 'best').sort(byFit)
  if (best.length < 2) return []
  const used = new Set<string>([best[0].id])
  const pool = () => best.filter(i => !used.has(i.id))
  const cards: ACAltCard[] = []
  // All-Rounder (샘플 임시 규칙, 확정은 데이터사이언티스트 Q34): 가장 약한 축의 상위 %가 가장 좋은 상품. 동점이면 종합 적합도
  const ar = pool().slice().sort((x, y) => weakestTopPercent(x, best) - weakestTopPercent(y, best) || byFit(x, y))[0]
  if (ar) { cards.push({ kind: 'allRounder', itemId: ar.id, stage: 1 }); used.add(ar.id) }
  // Industry Favorite: 1) 집행 건수 있음 중 건수 1위(동점이면 적합도) 2) 남은 상품 중 적합도 1위
  const withRuns = pool().filter(i => (i.industryRuns ?? 0) > 0)
    .sort((x, y) => (y.industryRuns! - x.industryRuns!) || byFit(x, y))
  const ifItem = withRuns[0] ?? pool()[0]
  if (ifItem) { cards.push({ kind: 'industryFavorite', itemId: ifItem.id, stage: withRuns[0] ? 1 : 2 }); used.add(ifItem.id) }
  // New Try: 1) 집행 건수를 아는 상품(Best Fit 전체 기준) 하위 30% 중 적합도 1위 2) 모름 중 적합도 1위 3) 남은 상품 중 적합도 1위
  const known = best.filter(i => i.industryRuns !== null)
  const cutCount = Math.max(1, Math.ceil(known.length * AC_NEW_TRY_RATIO))
  const lowest = new Set(known.slice().sort((x, y) => (x.industryRuns! - y.industryRuns!) || byFit(x, y)).slice(0, cutCount).map(i => i.id))
  const stage1 = pool().filter(i => lowest.has(i.id)).sort((x, y) => byFit(x, y) || (x.industryRuns! - y.industryRuns!))[0]
  const stage2 = pool().filter(i => i.industryRuns === null)[0]
  const stage3 = pool()[0]
  const nt = stage1 ?? stage2 ?? stage3
  if (nt) cards.push({ kind: 'newTry', itemId: nt.id, stage: stage1 ? 1 : stage2 ? 2 : 3 })
  return cards
}
// ---------- 차트 해석 유형 (화면정의서 5.4.1, V32) ----------
/** 유형 판정 임계값 (1위 점수 대비 비율). 확정은 SpinX 문서(15.1 Q25) */
export const AC_FIT_THRESHOLDS = { dominant: 0.08, cliff: 0.08, even: 0.15, boundary: 0.05 }
export interface ACFitProfile {
  shape: ACFitShape
  boundary: ACFitBoundary
  /** 낙차형일 때 떨어지기 직전까지의 개수(상위 k개) */
  cliffAt?: number
}
/** 차트 모양을 유형으로 분류. 화면 계산값으로 SpinX 결과를 검증할 때도 씀 */
export function classifyFit(items: ACResultItem[]): ACFitProfile {
  const best = items.filter(i => i.group === 'best').map(sumScore).sort((a, b) => b - a)
  const good = items.filter(i => i.group === 'good').map(sumScore).sort((a, b) => b - a)
  const top = best[0] || 1
  const t = AC_FIT_THRESHOLDS
  let shape: ACFitShape = 'gradual'
  let cliffAt: number | undefined
  if (best.length >= 2 && (best[0] - best[1]) / top >= t.dominant) {
    shape = 'dominant'
  } else {
    // Best Fit 안에서 가장 큰 낙차 지점 (2위 이후)
    let maxDrop = 0
    for (let k = 1; k < best.length - 1; k++) {
      const drop = (best[k] - best[k + 1]) / top
      if (drop > maxDrop) { maxDrop = drop; cliffAt = k + 1 }
    }
    if (maxDrop >= t.cliff) shape = 'cliff'
    else if ((best[0] - best[best.length - 1]) / top <= t.even) shape = 'even'
    if (shape !== 'cliff') cliffAt = undefined
  }
  const boundary: ACFitBoundary = good.length === 0 ? 'none'
    : (best[best.length - 1] - good[0]) / top >= t.boundary ? 'separated' : 'adjacent'
  return { shape, boundary, cliffAt }
}
