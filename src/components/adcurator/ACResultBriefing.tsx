import { AC_ATTRIBUTE_CATALOG, AC_TRAIT_CATALOG } from './sampleData'
import type { ACCurationResult } from './resultTypes'

interface ACResultBriefingProps {
  result: ACCurationResult
}

/** 완화 안내 (정책서 3.3.1 고정 문구). 제외한 항목이 있을 때만 제목 아래 */
const RELAX_NOTE = '모든 조건을 충족하는 매체·상품이 없어, 결과에 영향이 가장 적은 조건을 제외했어요.'

const uniq = (xs: (string | undefined)[]) => Array.from(new Set(xs.filter((x): x is string => !!x)))

interface BriefRow {
  label: string
  /** 반영한 라벨 */
  on: string[]
  /** 완화로 제외한 라벨 (같은 목록 끝에 옅은 색 + 취소선) */
  off?: string[]
  /** 값 뒤 muted 부가 설명 */
  note?: string
}

/**
 * 매체·상품 선별 요약 (화면정의서 3.3): 행 단위 `항목 | 값`.
 * 결과 데이터(생성 Step 2 속성·특성, 완화 여부, 평가 축)로 바로 그림. 문장 생성 없음(SpinX 표시 없음).
 * BudgetOpt 2.0 결과 상단 띠와 같은 회색 영역(본문 좌우·위 여백까지 꽉 채움)
 */
export function ACResultBriefing({ result }: ACResultBriefingProps) {
  const order = (id: string) => AC_ATTRIBUTE_CATALOG.findIndex(d => d.id === id)
  const conds = result.appliedConditions.slice().sort((a, b) => order(a.conditionId) - order(b.conditionId))
  const attrLabel = (id: string) => AC_ATTRIBUTE_CATALOG.find(d => d.id === id)?.label
  const traitLabel = (id: string) => AC_TRAIT_CATALOG.find(d => d.id === id)?.label

  const attrOn = uniq(conds.filter(c => !c.relaxed).map(c => attrLabel(c.conditionId)))
  const attrOff = uniq(conds.filter(c => c.relaxed).map(c => attrLabel(c.conditionId))).filter(l => !attrOn.includes(l))
  const traitOn = uniq(result.appliedTraits.filter(t => !t.relaxed).map(t => traitLabel(t.traitId)))
  const traitOff = uniq(result.appliedTraits.filter(t => t.relaxed).map(t => traitLabel(t.traitId))).filter(l => !traitOn.includes(l))
  const relaxed = attrOff.length + traitOff.length > 0

  const rows: BriefRow[] = [
    ...(traitOn.length + traitOff.length > 0 ? [{ label: '어울리는 특성', on: traitOn, off: traitOff }] : []),
    { label: '필요한 속성', on: attrOn, off: attrOff },
    {
      label: '적합도 평가 축',
      on: result.axes.map(a => a.name),
      // 캠페인 설명을 쓴 경우는 기본이라 표시하지 않음. 설명 없이 만든 경우만 맞춤 축이 아님을 알림
      note: result.axesFromDescription ? undefined : '기본 평가 축'
    }
  ]

  return (
    <section
      aria-label="매체·상품 선별 요약"
      className="-mx-8 -mt-6 px-8 py-[14px] bg-[hsl(var(--muted)/0.35)] border-b border-[hsl(var(--border))]"
    >
      <div className="text-[12px] font-semibold text-[hsl(var(--muted-foreground))]">매체·상품 선별 요약</div>
      {relaxed && <p className="m-0 mt-1 text-[12px] text-[hsl(var(--muted-foreground))]">{RELAX_NOTE}</p>}
      <dl className="m-0 mt-2 text-[13px] leading-[1.65]">
        {rows.map(r => (
          <div key={r.label} className="grid grid-cols-[104px_minmax(0,1fr)] gap-3 py-0.5">
            <dt className="text-[hsl(var(--muted-foreground))]">{r.label}</dt>
            <dd className="m-0 min-w-0 text-[hsl(var(--foreground)/0.9)]">
              {r.on.length === 0 && (r.off?.length ?? 0) === 0 && '없음'}
              {[
                ...r.on.map(l => ({ l, off: false })),
                ...(r.off ?? []).map(l => ({ l, off: true }))
              ].map((x, i) => (
                <span key={x.l}>
                  {i > 0 && ', '}
                  {x.off
                    ? <s className="text-[hsl(var(--muted-foreground))]" title="결과에서 제외된 조건">{x.l}</s>
                    : x.l}
                </span>
              ))}
              {r.note && <span className="ml-2 text-[hsl(var(--muted-foreground))]">{r.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
