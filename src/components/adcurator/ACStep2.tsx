import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ListPlus, RotateCcw, Search, X } from 'lucide-react'
import { SpinXSymbol } from '../spinx/SpinXSymbol'
import { ACAddCriteriaDialog } from './ACAddCriteriaDialog'
import { ACAnalysis, ACCondition, ACCreateFormData } from './types'
import { CONDITION_BY_ID, TRAIT_LABEL_BY_ID, orderValues } from './acConditions'

interface ACStep2Props {
  formData: ACCreateFormData
  setFormData: (data: ACCreateFormData) => void
  /** Step 1 맥락 분석 결과. 맥락이 없었으면 null */
  analysis: ACAnalysis | null
  isAnalyzing: boolean
  /** 다음 단계로 가려 했는지. true면 값이 빈 행에 에러 표시 */
  validationActive: boolean
}

const MAX_BUDGET_DIGITS = 6
/** SpinX 문장 타이핑 속도(ms/글자). BudgetOpt 2.0 SpinX 인사이트와 같은 값 */
const TYPING_SPEED_MS = 20
/** 타이핑이 끝난 뒤 특성 → 속성 영역이 차례로 나타나는 간격(ms) */
const SECTION_STAGGER_MS = 200

/**
 * Step 2 상세 설정 (정의서 4장).
 * Step 1 캠페인 설명에서 SpinX가 파싱한 기준(기준 + 항목 값)을 행으로 매핑. 사용자는 값을 확인·수정하고, 필요하면 [속성 선택]으로 더하거나 뺌.
 */
export function ACStep2({ formData, setFormData, analysis, isAnalyzing, validationActive }: ACStep2Props) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const rows = formData.conditions
  const setCount = rows.filter(r => r.values.length > 0).length
  const hasContext = !!(formData.contextFile || formData.description.trim())
  const traitIds = formData.traits.filter(id => TRAIT_LABEL_BY_ID[id])
  const traitLabels = traitIds.map(id => TRAIT_LABEL_BY_ID[id])
  const keptTraitCount = traitIds.filter(id => !formData.excludedTraits.includes(id)).length
  // 키워드 빼기·되돌리기 (뺀 키워드는 자리에 흐리게 남음)
  const toggleTraitExcluded = (id: string) => setFormData({
    ...formData,
    excludedTraits: formData.excludedTraits.includes(id) ? formData.excludedTraits.filter(x => x !== id) : [...formData.excludedTraits, id]
  })
  const hasTraits = hasContext && traitLabels.length > 0
  const hasAttributes = hasContext && (analysis?.filled ?? 0) > 0

  // SpinX 안내 문장: 찾은 것(특성·속성)에 따라 분기
  const spinxMessage = !hasContext
    ? '캠페인 설명을 입력하면 이번 캠페인에 맞는 특성과 속성을 찾아 드려요.'
    : hasTraits && hasAttributes
      ? '캠페인 설명을 읽고 이번 캠페인에 맞는 특성과 속성을 찾았어요.'
      : hasTraits
        ? '캠페인 설명을 읽고 이번 캠페인에 맞는 특성을 찾았어요. 원하는 매체나 소재를 더 적어 주시면 꼭 필요한 속성도 찾아 드려요.'
        : hasAttributes
          ? '캠페인 설명을 읽고 이번 캠페인에 맞는 속성을 찾았어요. 캠페인 시기나 상황을 더 적어 주시면 어울리는 특성도 찾아 드려요.'
          : '캠페인 시기나 상황, 원하는 매체·소재를 더 적어 주시면 이번 캠페인에 맞는 특성과 속성을 찾아 드려요.'

  // 속성 영역 타이틀: 특성 타이틀과 같은 형식
  const attributeTitle = hasAttributes
    ? '이번 캠페인에 꼭 필요한 속성을 찾았어요'
    : '이번 캠페인에 꼭 필요한 속성이 있다면 추가해주세요'

  const updateRow = (id: string, values: string[]) =>
    setFormData({ ...formData, conditions: rows.map(r => (r.id === id ? { id, values: orderValues(id, values), source: 'user' as const } : r)) })
  const removeRow = (id: string) => setFormData({ ...formData, conditions: rows.filter(r => r.id !== id) })
  // 속성 선택 다이얼로그 확인: 계속 체크된 행은 값·입력 주체를 그대로 두고, 새로 체크한 속성은 값이 빈 행으로 뒤에 추가, 해제한 속성은 삭제
  const applySelection = (ids: string[]) => {
    const kept = rows.filter(r => ids.includes(r.id))
    const added = ids.filter(id => !rows.some(r => r.id === id)).map(id => ({ id, values: [] }))
    setFormData({ ...formData, conditions: [...kept, ...added] })
    setIsDialogOpen(false)
  }

  // 등장 연출: 분석이 막 끝났을 때 한 번만. SpinX 문장을 타이핑한 뒤 아래 영역을 차례로 보여 줌.
  // Step 2로 다시 돌아오거나 동작 줄이기 설정이면 연출 없이 바로 표시
  const wasAnalyzing = useRef(isAnalyzing)
  const [typedLength, setTypedLength] = useState<number | null>(null)
  const [shownSections, setShownSections] = useState(2)
  useEffect(() => {
    const justFinished = wasAnalyzing.current && !isAnalyzing
    wasAnalyzing.current = isAnalyzing
    if (!justFinished || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timers: number[] = []
    let i = 0
    setTypedLength(0)
    setShownSections(0)
    const typing = window.setInterval(() => {
      i++
      if (i < spinxMessage.length) { setTypedLength(i); return }
      window.clearInterval(typing)
      setTypedLength(null)
      timers.push(window.setTimeout(() => setShownSections(1), SECTION_STAGGER_MS))
      timers.push(window.setTimeout(() => setShownSections(2), SECTION_STAGGER_MS * 2))
    }, TYPING_SPEED_MS)
    return () => { window.clearInterval(typing); timers.forEach(t => window.clearTimeout(t)); setTypedLength(null); setShownSections(2) }
  }, [isAnalyzing]) // eslint-disable-line react-hooks/exhaustive-deps
  const isTyping = typedLength !== null
  const sectionClass = (order: number) =>
    `transition-opacity duration-200 ${shownSections >= order ? 'opacity-100' : 'opacity-0 pointer-events-none'}`

  if (isAnalyzing) {
    return (
      <div className="w-[800px]">
        <h2 className="text-xl font-semibold mb-6">상세 설정 <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">(선택)</span></h2>
        <div className="min-h-[360px] flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]" aria-live="polite">
          <SpinXSymbol size={40} motion="active" title="" className="rotate-45" />
          <div className="text-sm font-medium text-[hsl(var(--foreground))]">캠페인 설명을 읽고 있어요...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-[800px] font-[Paperlogy,sans-serif]">
      <h2 className="text-xl font-semibold mb-6">상세 설정 <span className="text-sm font-normal text-[hsl(var(--muted-foreground))]">(선택)</span></h2>

      {/* SpinX 안내: 찾은 결과에 따라 분기. 박스 없이 심볼 + 문장 (배경 레이어는 표 하나만) */}
      <div className="flex items-start gap-2 mb-8">
        <SpinXSymbol size={13} motion={isTyping ? 'active' : 'idle'} title="" className="rotate-45 shrink-0 mt-[3px]" />
        <p className="m-0 flex-1 text-[13px] leading-[1.6] text-[hsl(var(--foreground))]" aria-label={spinxMessage}>
          {isTyping ? spinxMessage.slice(0, typedLength) : spinxMessage}
          {/* 커서 blink는 애니메이션이라 인라인 유지 (BudgetOpt 2.0 SpinX 인사이트와 같은 방식) */}
          {isTyping && <span aria-hidden className="opacity-40" style={{ animation: 'spinx-cursor-blink 0.8s step-end infinite' }}>|</span>}
        </p>
      </div>

      {/* 특성: 찾은 경우에만 표시. 카탈로그에 정의된 특성 이름을 모두 표시(1px 세로 구분선). 반영 여부는 라디오(기본 반영) */}
      {hasTraits && (
        <div className={sectionClass(1)}>
          <label className="block text-sm font-medium mb-1">이번 캠페인에 어울리는 특성을 찾았어요</label>
          <p className="m-0 mb-3 text-xs leading-[1.6] text-[hsl(var(--muted-foreground))]">
            이 특성이 있는 매체·상품을 우선 선별해요. 필요 없는 특성은 빼고, 특성 없이 선별하려면 '특성 반영 안 함'을 선택해주세요.
          </p>
          {/* 키워드: 1px 테두리 + 표 헤더 행과 같은 muted 배경 박스(속성 표 헤더 행과 같은 배경). 키워드 사이는 1px 세로 구분선,
              줄이 넘어가면 각 줄 맨 앞 구분선은 잘라 냄. 평소에는 글자만 보이고, 마우스를 올린 키워드에만 ×(뺀 키워드는 되돌리기) 표시.
              '특성 반영 안 함'이면 박스 전체를 흐리게 하고 조작을 막아 반영되지 않음을 보여 줌 */}
          <div
            aria-disabled={!formData.traitsApplied}
            className={`px-4 py-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--muted)/0.5)] transition-opacity duration-200 ${formData.traitsApplied ? '' : 'opacity-40 pointer-events-none select-none'}`}
          >
            <div className="overflow-hidden">
              <ul className="m-0 p-0 list-none flex flex-wrap gap-y-2 -ml-[13px]">
                {traitIds.map(id => {
                  const label = TRAIT_LABEL_BY_ID[id]
                  const isExcluded = formData.excludedTraits.includes(id)
                  return (
                    <li
                      key={id}
                      className="group inline-flex items-center gap-1 whitespace-nowrap pl-3 pr-2 border-l border-[hsl(var(--border))] text-[13px] leading-[1.4] font-medium"
                    >
                      <span className={isExcluded ? 'line-through text-[hsl(var(--muted-foreground))]' : 'text-[hsl(var(--foreground))]'}>{label}</span>
                      <button
                        type="button"
                        tabIndex={formData.traitsApplied ? 0 : -1}
                        onClick={() => toggleTraitExcluded(id)}
                        aria-label={isExcluded ? `${label} 다시 반영` : `${label} 빼기`}
                        title={isExcluded ? '다시 반영' : '빼기'}
                        className="w-4 h-4 inline-flex items-center justify-center rounded border-0 bg-transparent text-[hsl(var(--muted-foreground))] opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[hsl(var(--foreground))]"
                      >
                        {isExcluded ? <RotateCcw size={12} /> : <X size={12} />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
          {/* 모두 뺐을 때만 안내 (특성 반영 안 함과는 구분: 반영하되 남은 특성이 0개) */}
          {formData.traitsApplied && keptTraitCount === 0 && (
            <div className="text-xs mt-2 text-[hsl(var(--muted-foreground))]">특성 없이 선별해요.</div>
          )}
          {/* 반영 여부: 별도 라벨 없이 옵션 이름이 무엇을 반영하는지 말함 (설명은 서브 설명에). 레디셋 라디오 형식(BudgetOpt 2.0 업종 결정 방식과 같음) */}
          <div className="flex gap-6 mt-3">
            {([[true, '특성 반영'], [false, '특성 반영 안 함']] as const).map(([applied, label]) => (
              <label key={label} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="traitsApplied"
                  checked={formData.traitsApplied === applied}
                  onChange={() => setFormData({ ...formData, traitsApplied: applied })}
                  className="accent-[hsl(var(--primary))]"
                />
                <span className="font-medium">{label}</span>
              </label>
            ))}
          </div>
          {/* 특성 영역과 속성 영역 구분 (1px 구분선). 특성 영역이 없으면 함께 숨김 */}
          <hr className="border-0 border-t border-[hsl(var(--border))] my-8" />
        </div>
      )}

      <div className={sectionClass(hasTraits ? 2 : 1)}>
      <label className="block text-sm font-medium mb-1">{attributeTitle}</label>
      <p className="m-0 mb-3 text-xs leading-[1.6] text-[hsl(var(--muted-foreground))]">
        이 속성을 지원하는 매체·상품만 선별해요. 값은 직접 고치거나 추가할 수 있어요.
      </p>

      {/* Reach Caster 광고상품(채널) 표와 같은 구성: 상단 바 → 헤더 행 → 행 */}
      <div className="rounded-lg border border-[hsl(var(--border))]">
        <div className="flex items-center justify-between px-4 py-2.5 rounded-t-lg bg-[hsl(var(--muted)/0.3)] border-b border-[hsl(var(--border))]">
          <span className="text-[13px] font-medium text-[hsl(var(--foreground))]">{setCount}개 속성</span>
          <button type="button" onClick={() => setIsDialogOpen(true)} className="btn btn-primary btn-sm flex items-center gap-1.5">
            <ListPlus size={14} />
            속성 선택
            {/* 표에 있는 기준 수 (Reach Caster "상품 추가" 버튼의 개수 뱃지와 같은 형식) */}
            {rows.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-[10px] text-[11px] font-semibold bg-[hsl(var(--background)/0.2)]">{rows.length}</span>
            )}
          </button>
        </div>
        {rows.length === 0 ? (
          // Reach Caster 광고상품 빈 상태와 같은 형식
          <div className="m-3 py-8 px-10 flex flex-col items-center gap-2.5 text-center border border-dashed border-[hsl(var(--border))] rounded-lg text-[hsl(var(--muted-foreground))]">
            <ListPlus size={24} className="opacity-50" />
            <div className="text-[13px]">'속성 선택' 버튼을 클릭하여 속성을 추가하세요</div>
          </div>
        ) : (
        <>
        <div className="grid grid-cols-[170px_1fr_96px_24px] gap-3 px-4 py-3 bg-[hsl(var(--muted)/0.5)] border-b border-[hsl(var(--border))] text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          <div>기준명</div>
          <div>상세 항목</div>
          <div>입력</div>
          <div />
        </div>
        {rows.map(r => (
          <CriteriaRow
            key={r.id}
            row={r}
            showError={validationActive && r.values.length === 0}
            onChange={values => updateRow(r.id, values)}
            onRemove={() => removeRow(r.id)}
          />
        ))}
        </>
        )}
      </div>

      </div>

      {isDialogOpen && (
        <ACAddCriteriaDialog selectedIds={rows.map(r => r.id)} onConfirm={applySelection} onClose={() => setIsDialogOpen(false)} />
      )}
    </div>
  )
}

interface CriteriaRowProps {
  row: ACCondition
  /** 값이 비어 있을 때 에러 표시 (표에 있는 기준은 값이 필수) */
  showError: boolean
  onChange: (values: string[]) => void
  onRemove: () => void
}

/** 상세 항목 필수 에러 문구: 값을 고르는 기준은 선택, 예산 같은 금액 기준은 입력 */
export const criteriaErrorText = (money?: boolean) => (money ? '항목을 입력해주세요.' : '항목을 선택해주세요.')

function CriteriaRow({ row, showError, onChange, onRemove }: CriteriaRowProps) {
  const def = CONDITION_BY_ID[row.id]
  if (!def) return null
  return (
    <div className="grid grid-cols-[170px_1fr_96px_24px] gap-3 items-center px-4 py-2.5 border-b border-[hsl(var(--border))] last:border-b-0">
      <div className="text-[13px] text-[hsl(var(--foreground))]">{def.label}</div>

      <div>
        {def.money ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={row.values[0] ? Number(row.values[0]).toLocaleString() : ''}
              onChange={e => {
                const digits = e.target.value.replace(/[^0-9]/g, '').replace(/^0+/, '').slice(0, MAX_BUDGET_DIGITS)
                onChange(digits ? [digits] : [])
              }}
              placeholder="예) 2,000"
              aria-label={`${def.label} (만 원)`}
              className={`input w-36 text-right ${showError ? 'border-[hsl(var(--destructive))]' : ''}`}
            />
            <span className="text-[13px] text-[hsl(var(--muted-foreground))]">만 원</span>
          </div>
        ) : (
          <ValueSelect values={def.values} selected={row.values} onChange={onChange} hasError={showError} />
        )}
        {showError && <div className="text-[11px] mt-1 text-[hsl(var(--destructive))]">{criteriaErrorText(def.money)}</div>}
      </div>

      <SourceCell row={row} />

      {(
        <button
          type="button"
          aria-label={`${def.label} 삭제`}
          title="삭제"
          onClick={onRemove}
          className="w-6 h-6 rounded inline-flex items-center justify-center border-0 bg-transparent text-[hsl(var(--muted-foreground))] transition-colors duration-200 hover:bg-[hsl(var(--destructive)/0.1)] hover:text-[hsl(var(--destructive))]"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

/** 입력 출처: SpinX가 채운 값 / 직접 입력 */
interface SourceCellProps {
  row: ACCondition
}

function SourceCell({ row }: SourceCellProps) {
  if (row.source === 'spinx') {
    return (
      <div className="w-fit">
        <span className="flex items-center gap-1 text-[11px] font-medium text-[hsl(var(--foreground))]">
          <SpinXSymbol size={12} motion="idle" title="" className="rotate-45 shrink-0" />
          SpinX
        </span>
      </div>
    )
  }
  if (row.source === 'user' && row.values.length) return <span className="text-[11px] text-[hsl(var(--muted-foreground))]">직접 입력</span>
  return <span className="text-[11px] text-[hsl(var(--muted-foreground))]">—</span>
}

/** 복수 선택 드롭다운 (체크박스 목록, 바깥 클릭 시 닫힘) */
interface ValueSelectProps {
  values: string[]
  selected: string[]
  onChange: (v: string[]) => void
  hasError?: boolean
}

function ValueSelect({ values, selected, onChange, hasError = false }: ValueSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isOpen) { setSearchQuery(''); return }
    const handleMouseDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false) }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [isOpen])

  // 닫힌 상태 표시: 고른 값을 가운뎃점으로 잇고, 칸을 넘으면 들어가는 만큼만 보여 주고 "외 N개" (다른 솔루션 요약의 "외 N개"와 같은 표기)
  const labelRef = useRef<HTMLSpanElement>(null)
  const [selectedLabel, setSelectedLabel] = useState(selected.join(' · '))
  useLayoutEffect(() => {
    const el = labelRef.current
    if (!el) return
    const fit = () => {
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx) { setSelectedLabel(selected.join(' · ')); return }
      const cs = getComputedStyle(el)
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const width = el.clientWidth
      for (let k = selected.length; k >= 1; k--) {
        const text = selected.slice(0, k).join(' · ') + (k < selected.length ? ` 외 ${selected.length - k}개` : '')
        if (ctx.measureText(text).width <= width || k === 1) { setSelectedLabel(text); return }
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [selected.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  // 모든 값 드롭다운에 검색창 표시. 부분 일치, 대소문자 무시, 앞뒤 공백 트리밍, 실시간 (Step 1 브랜드 검색과 같은 형식)
  const term = searchQuery.trim().toLowerCase()
  const visibleValues = term ? values.filter(v => v.toLowerCase().includes(term)) : values

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`input w-full flex items-center justify-between gap-2 text-left text-[13px] ${hasError ? 'border-[hsl(var(--destructive))]' : ''} ${selected.length ? 'text-[hsl(var(--foreground))]' : 'text-[hsl(var(--muted-foreground))]'}`}
      >
        <span ref={labelRef} className="flex-1 min-w-0 truncate">{selected.length ? selectedLabel : '선택하세요'}</span>
        <ChevronDown size={14} className="shrink-0" />
      </button>
      {isOpen && (
        <div className="dropdown absolute top-full left-0 right-0 mt-1 z-[1000] flex flex-col">
          <div className="p-2 border-b border-[hsl(var(--border))]">
            <div className="relative">
              <Search size={16} className="absolute left-2 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="항목 검색..."
                className="input pl-8 text-sm"
                autoFocus
              />
            </div>
          </div>
          <div className="p-1 max-h-[280px] overflow-y-auto custom-scrollbar">
            {visibleValues.length === 0 && (
              <div className="py-6 text-center text-[13px] text-[hsl(var(--muted-foreground))]">검색 결과가 없습니다.</div>
            )}
            {visibleValues.map(v => (
              <label key={v} className="dropdown-item cursor-pointer gap-2">
                <input
                  type="checkbox"
                  checked={selected.includes(v)}
                  onChange={() => onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v])}
                  className="w-4 h-4 cursor-pointer accent-[hsl(var(--primary))]"
                />
                {v}
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
