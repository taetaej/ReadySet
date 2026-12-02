import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { SpinXSymbol } from '../spinx/SpinXSymbol'
import { AC_ATTRIBUTE_CATALOG, AC_TRAIT_CATALOG } from './sampleData'
import type { ACCurationResult } from './resultTypes'

interface ACResultBriefingProps {
  result: ACCurationResult
}

/** 불릿 길이 (공백 포함). 넘치면 라벨을 `외 N개`로 줄임 */
const BRIEFING_LEN = { min: 50, max: 160 }

/** 최소 길이(50자)를 넘는 첫 문장. 모두 짧으면 가장 긴 것 */
const atLeast = (...cands: string[]) => cands.find(t => t.length >= BRIEFING_LEN.min) ?? cands[cands.length - 1]
const uniq = (xs: (string | undefined)[]) => Array.from(new Set(xs.filter((x): x is string => !!x)))

/** 라벨 나열: 다 쓰되 문장이 상한을 넘으면 뒤에서부터 `외 N개`로 줄임 */
function listText(labels: string[], n: number): string {
  return labels.slice(0, n).join(', ') + (n < labels.length ? ` 외 ${labels.length - n}개` : '')
}
/** 두 목록(적용·완화)을 한 문장에. 넘치면 적용 목록부터 줄이고, 그다음 완화 목록을 줄임 */
function fitLists(a: string[], b: string[], sentence: (la: string, lb: string) => string): string {
  for (let nb = b.length; nb >= Math.min(1, b.length); nb--) {
    for (let na = a.length; na >= Math.min(1, a.length); na--) {
      const t = sentence(listText(a, na), listText(b, nb))
      if (t.length <= BRIEFING_LEN.max) return t
    }
  }
  return sentence(listText(a, Math.min(1, a.length)), listText(b, Math.min(1, b.length)))
}

/**
 * SpinX 브리핑 불릿 (샘플). 실제로는 SpinX가 결과 데이터·정책 문구만 근거로 작성함(추측·해석 없음).
 * 최대 3개: ① 속성(+완화) ② 특성(+완화, 특성이 없으면 생략) ③ 평가 축
 */
function briefingBullets(result: ACCurationResult): string[] {
  const order = (id: string) => AC_ATTRIBUTE_CATALOG.findIndex(d => d.id === id)
  const conds = result.appliedConditions.slice().sort((x, y) => order(x.conditionId) - order(y.conditionId))
  const attrLabel = (id: string) => AC_ATTRIBUTE_CATALOG.find(d => d.id === id)?.label
  const traitLabel = (id: string) => AC_TRAIT_CATALOG.find(d => d.id === id)?.label
  const out: string[] = []
  // ① 어울리는 특성: 반영한 키워드만. 없으면 줄 없음
  const traitOn = uniq(result.appliedTraits.filter(t => !t.relaxed).map(t => traitLabel(t.traitId)))
  if (traitOn.length) out.push(fitLists(traitOn, [], on => atLeast(
    `어울리는 특성(${on})에 해당하는 매체·상품일수록 순위를 높여 우선 고려했습니다.`,
    `어울리는 특성(${on})에 해당하는 매체·상품일수록 같은 조건에서도 순위를 높여 우선 고려했습니다.`
  )))
  // ② 꼭 필요한 속성: 적용한 속성 + 결과가 적어 제외한 속성
  const attrOn = uniq(conds.filter(c => !c.relaxed).map(c => attrLabel(c.conditionId)))
  const attrOff = uniq(conds.filter(c => c.relaxed).map(c => attrLabel(c.conditionId))).filter(l => !attrOn.includes(l))
  const off = (l: string) => (attrOff.length ? ` 결과가 적어 일부 속성(${l})은 제외했습니다.` : '')
  if (attrOn.length) out.push(fitLists(attrOn, attrOff, (on, o) => atLeast(
    `꼭 필요한 속성(${on})을 적용해 이를 갖춘 매체·상품만 선별했습니다.${off(o)}`,
    `꼭 필요한 속성(${on})을 적용해 이 속성을 모두 갖춘 매체·상품만 결과에 남겼습니다.${off(o)}`
  )))
  else if (attrOff.length) out.push(fitLists([], attrOff, (_, o) => `결과가 적어 꼭 필요한 속성(${o})을 모두 제외하고, 전체 매체·상품을 대상으로 평가했습니다.`))
  else out.push('꼭 필요한 속성은 적용하지 않았습니다. 전체 매체·상품을 대상으로 캠페인 적합도를 평가했습니다.')
  // ③ 캠페인 적합도 평가: 무엇인지 + 어떤 축으로 평가했는지
  const axisList = result.axes.map(a => a.name).join(', ')
  out.push(`캠페인 적합도 평가 축(${axisList})으로 매체·상품이 이번 캠페인에 얼마나 맞는지 평가했습니다.${result.axesFromDescription ? ' 평가 축은 캠페인 설명을 바탕으로 정했습니다.' : ''}`)
  return out
}

/**
 * 상단 SpinX 브리핑 (화면정의서 3.3): 헤더 아래 한 줄 바 + 펼침.
 * 시나리오 비교 결과의 `Comparison Health Check` 바와 같은 패턴: 접힌 상태에서 한 줄 요약, 클릭하면 SpinX 불릿 펼침.
 * 기본은 접힘(목록까지의 거리를 줄임). 새로고침·재진입하면 접힌 상태로 돌아감.
 * 요약표 버전은 /tmp/ac_ar_bak/ACResultBriefing.table.tsx
 */
export function ACResultBriefing({ result }: ACResultBriefingProps) {
  const [open, setOpen] = useState(false)
  const bullets = briefingBullets(result)
  if (bullets.length === 0) return null
  const relaxed = result.appliedConditions.some(c => c.relaxed) || result.appliedTraits.some(t => t.relaxed)
  // 접힌 줄 요약 (위에서부터 처음 맞는 하나, 화면정의서 3.3): 조건 제외 → 속성·특성 조합
  const hasAttr = result.appliedConditions.some(c => !c.relaxed)
  const hasTrait = result.appliedTraits.some(t => !t.relaxed)
  const summary = relaxed
    ? '조건을 모두 충족하는 매체·상품이 적어, 일부 조건을 제외했습니다.'
    : hasTrait && hasAttr ? '어울리는 특성과 꼭 필요한 속성을 반영해 선별했습니다.'
    : hasAttr ? '꼭 필요한 속성을 반영해 선별했습니다.'
    : hasTrait ? '어울리는 특성을 반영해 선별했습니다.'
    : '캠페인 적합도 평가 축으로 전체 매체·상품을 선별했습니다.'
  return (
    <section aria-label="SpinX 선별 기준 요약" className="-mx-8 -mt-6">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-1.5 px-8 py-2 bg-transparent border-none border-b border-solid border-[hsl(var(--border))] cursor-pointer text-left"
      >
        <SpinXSymbol size={13} motion="idle" title="" className="rotate-45 shrink-0" />
        <span className="text-[12px] text-[hsl(var(--foreground))] shrink-0">SpinX 선별 요약</span>
        <span className="ml-1 text-[11px] text-[hsl(var(--muted-foreground))] truncate min-w-0">{summary}</span>
        <span className="ml-auto inline-flex items-center gap-1 shrink-0 text-[hsl(var(--muted-foreground))]">
          <span className="text-[11px]">Summary Overview</span>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>
      {open && (
        <div className="px-8 py-[14px] bg-[hsl(var(--muted)/0.35)] border-b border-[hsl(var(--border))]">
          {/* 목록 열 헤더의 SpinX 안내와 같은 톤·스타일 */}
          <div className="mb-2 text-[12px] font-medium text-[hsl(var(--muted-foreground))]">
            SpinX가 이 캠페인에 맞춰 적용한 선별 기준을 요약해 드려요
          </div>
          <ul className="m-0 pl-[18px] list-disc flex flex-col gap-1 text-[12.5px] leading-[1.65] text-[hsl(var(--foreground)/0.9)] marker:text-[hsl(var(--muted-foreground))]">
            {bullets.map((b, i) => <li key={i}>{b}</li>)}
          </ul>
        </div>
      )}
    </section>
  )
}
