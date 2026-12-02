// Ad Curator 큐레이션 결과 화면 타입·상수 (화면정의서 plan/spec/AdCurator_CurationResult_Spec.md 13장)
// 점수·순위·문구는 데이터사이언티스트가 정의해 결과로 제공하는 값이며, 화면은 산출 방식을 정의하지 않음.
import type { ACCuration } from './types'

/** 적합도 그룹. Low Fit은 결과 화면에서 다루지 않음 */
export type ACFitGroup = 'best' | 'good'

/** 화면 권한 역할. canEdit = admin | marketer */
export type ACResultRole = 'admin' | 'marketer' | 'agency' | 'client'

/** 평가 축(5개 또는 6개). 배열 순서 = 범례·막대 칸·레이더 순서 */
export interface ACEvalAxis {
  id: string
  name: string
}

/**
 * 매체 프로모션 1건 (화면정의서 6.10.3). RDB에 정형 데이터로 관리되며 결과 생성 시점 값을 그대로 씀.
 * 문구는 MTS 2.0 원문 구절을 그대로 옮긴 값(새 말 없음)
 */
export interface ACPromotion {
  name: string
  /** 원문 기간 표기 그대로 (예: '26년 4Q', '2026.10.01 ~ 2026.12.31') */
  periodText: string
  /** periodText를 날짜로 바꾼 값 (yyyy-mm-dd, 항상 있음). 캠페인 기간과 겹치는지 판정 */
  startDate: string
  endDate: string
  /** 혜택: 받는 것 (1개 이상). 모두 굵게 */
  benefits: string[]
  /** 대상·조건: 받기 위한 자격·조건. 모두 표시 */
  conditions: string[]
  /** 유의사항: 나머지 프로모션 문장(적용 방식·한도·위약금·수수료 등). 3개까지 + 펼치기 */
  notes: string[]
  sourceUrl: string
}

/**
 * 상품 속성(6.10.2). 라벨·값은 큐레이션 생성 Step 2 속성 카탈로그(AC_CONDITION_CATALOG)와 같은 표기.
 * 값이 없는 항목은 undefined → 팝업에서 행 자체를 숨김
 */
export interface ACProductAttributes {
  /** 세부 목적 (카탈로그 값, 예: '웹 전환') */
  objectives?: string[]
  buyType?: '보장형' | '성과형'
  /** 보장 형태. 보장형일 때만 (예: '기간 보장(CPT)') */
  guarantee?: string
  /** 과금 방식 (예: '클릭 과금(CPC)') */
  billing?: string
  /** 지면 (예: '카카오톡 비즈보드') */
  placements?: string[]
  /** 소재 형식 (예: '이미지', '동영상') */
  formats?: string[]
  /** 영상 형식. 동영상 소재일 때만 (예: '스킵 불가') */
  videoFormat?: string
  devices?: string[]
  /** 최소 집행 금액(만 원) */
  minBudgetManwon?: number
  recommendedTarget?: string
}

export type ACAttributeKey = keyof ACProductAttributes

/** 결과 매체·상품 1건 */
export interface ACResultItem {
  id: string
  group: ACFitGroup
  /** 그룹 내 종합 적합도 순위(1~). 목록 순위·차트 그린(1위)·카드 기준 */
  rank: number
  /** BudgetOpt 2.0 연계: 미지원 매체 (KPI와 무관하게 항상 제외). 카탈로그에 없는 상품은 화면에서 따로 판별 */
  boUnsupported?: boolean
  /** BudgetOpt 2.0 연계: 이 업종에서 모델 학습 결과가 없는 KPI 목록 (해당 KPI를 고르면 제외) */
  boNoModelKpis?: string[]
  /** 카탈로그 원문 매체명 */
  mediaName: string
  /** 카탈로그 원문 광고상품명 */
  productName: string
  /** 상품 설명: 30자 이내 명사구, 지면 포함, 마침표 없음 (목록 행) */
  description: string
  /** 선별 단위 (6.10). 상품 상세 설명 끝맺음을 정함: product → `광고 상품입니다.` / media → `매체입니다.` */
  unit: 'product' | 'media'
  /** 상품 상세 설명 (6.10): 40~55자 한 문장, 매체·상품마다 고정. 지면·형식·세부 목적을 쉬운 말로, 표 값 나열·선정 근거·수치 없음 */
  detail: string
  /** 결론 구절: 15~25자, 해요체 */
  headline: string
  /** 근거: 1~2문장, 결론과 합쳐 150자 이내, 캠페인 입력값 연결 1개 이상 */
  reason: string
  /** 축 id → 점수. 원값은 화면에 표시하지 않음 */
  axisScores: Record<string, number>
  attributes: ACProductAttributes
  /** 입력 속성 기준과 맞는 속성(✓) */
  matchedAttributeKeys: ACAttributeKey[]
  /** 완화로 제외된 조건에 해당하는 속성(조건 완화) */
  relaxedAttributeKeys: ACAttributeKey[]
  /** 원본 프로모션 목록. 표시용 1개는 pickPromotion으로 고름 */
  promotions: ACPromotion[]
  /** BudgetOpt 2.0 지원 상품 여부 (미지원은 BudgetOpt로 넘기지 않음) */
  boSupported: boolean
  /** 같은 업종 캠페인 집행 건수. 0 = 집계됐고 기록 없음, null = 모름(집계 안 됨, 0건으로 보지 않음) */
  industryRuns: number | null
}

/** Curation Highlights 카드 3장 고정 (All-Rounder → Industry Favorite → New Try, 화면정의서 4장). 모두 목록 1위와 다른 상품 */
export interface ACAltCard {
  kind: 'allRounder' | 'industryFavorite' | 'newTry'
  itemId: string
  /** 선정 단계 (화면정의서 4.3). 1 = 기본 기준, 2 이상 = 대체 단계 */
  stage: number
}
/** 차트 해석 유형 (화면정의서 5.4.1). 화면에는 노출하지 않음 */
export type ACFitShape = 'dominant' | 'cliff' | 'even' | 'gradual'
export type ACFitBoundary = 'separated' | 'adjacent' | 'none'

/** 반영된 조건 모달(3.3)의 Step 2 선별 기준 행 */
export interface ACAppliedCondition {
  /** AC_CONDITION_CATALOG의 id */
  conditionId: string
  values: string[]
  /** `{값} 제외` 행 */
  exclude?: boolean
  /** 완화로 제외된 행 */
  relaxed?: boolean
}

/** 생성 Step 2에서 입력한 특성 (AC_TRAIT_CATALOG의 id) */
export interface ACAppliedTrait {
  traitId: string
  /** 완화로 제외된 특성 */
  relaxed?: boolean
}
/** 큐레이션 결과 스냅샷 (생성 시점 기준, 다시 계산하지 않음) */
export interface ACCurationResult {
  curation: ACCuration
  axes: ACEvalAxis[]
  /** false면 범례 `기본 평가 축` (캠페인 설명 없이 생성) */
  axesFromDescription: boolean
  /** 평가 KPI와 효율 지표 (평가 축 이름) */
  evalKpi: { label: string; metric: string }
  /** 전체 풀(입력 조건 적용 전 큐레이션 대상 수) */
  totalPool: number
  items: ACResultItem[]
  bestMatchId: string
  /** Industry Favorite → New Try 순서, 항상 2장 */
  altCards: ACAltCard[]
  /** 생성 Step 2 속성 조건 (AC_ATTRIBUTE_CATALOG 기준) */
  appliedConditions: ACAppliedCondition[]
  /** 생성 Step 2 특성 조건 (AC_TRAIT_CATALOG 기준) */
  appliedTraits: ACAppliedTrait[]
  /** SpinX 차트 해석. null = 생성 실패 */
  insight: string | null
  /** Focus Picks SpinX 해석(카드별 선정 이유). null = 생성 실패 → 숨김 */
  altInsight: string | null
  /** 생성 시점 yyyy-mm-dd */
  generatedAt: string
  /** 이 결과를 만들 때 쓴 매체·상품 데이터의 업데이트 일시 (yyyy-mm-dd hh:mm) */
  poolUpdatedAt: string
}

/** 목록 검색·필터 상태 (Best Fit·Good Fit 두 구역 공통) */
export interface ACResultFilters {
  search: string
  /** 매체 프로모션 포함·미포함 다중 선택(OR). 비어 있으면 전체 */
  promo: ACPromoFilter[]
}

export type ACPromoFilter = 'included' | 'excluded'

export const AC_PROMO_FILTER_OPTIONS: { value: ACPromoFilter; label: string }[] = [
  { value: 'included', label: '포함' },
  { value: 'excluded', label: '미포함' }
]

export const AC_EMPTY_FILTERS: ACResultFilters = { search: '', promo: [] }

/** 매체 프로모션 제공 여부. 이번 버전은 제공하지 않음(목록 링크·팝업 영역·안내 툴팁 문구 모두 숨김) */
export const AC_PROMOTION_ENABLED = false
/** 담기 최대 개수. BudgetOpt 2.0 상한(30개)보다 넉넉히 두고, 전달 30개 초과는 연계 다이얼로그에서 빼게 함 */
export const AC_PICK_MAX = 50
/** 목록 더 보기 단위 */
export const AC_PAGE_SIZE = 10

/** 상품 팝업 속성 표시 순서와 항목명 (6.10.2) */
// 생성 Step 2 속성 카탈로그 순서(예산 제외) → 최소 집행 금액 → 추천 타겟. 값 없는 항목은 숨김
export const AC_ATTRIBUTE_ROWS: { key: ACAttributeKey; label: string }[] = [
  { key: 'objectives', label: '세부 목적' },
  { key: 'buyType', label: '구매 방식' },
  { key: 'guarantee', label: '보장 형태' },
  { key: 'billing', label: '과금 방식' },
  { key: 'placements', label: '지면' },
  { key: 'formats', label: '소재 형식' },
  { key: 'videoFormat', label: '영상 형식' },
  { key: 'devices', label: '디바이스' },
  { key: 'minBudgetManwon', label: '최소 집행 금액' },
  { key: 'recommendedTarget', label: '추천 타겟' }
]
