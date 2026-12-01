import { Check, Plus } from 'lucide-react'
import type { ACResultItem } from './resultTypes'
import { ACProductName } from './ACProductName'
import { formatRank } from './resultUtils'

/** 행 그리드: 순위 | 매체·상품 | 선별 이유 | 담기. 열 헤더와 공유 */
export const AC_ROW_GRID = 'grid grid-cols-[40px_minmax(0,390px)_minmax(0,1fr)_88px] gap-x-8'

interface ACResultRowProps {
  item: ACResultItem
  hasPromotion: boolean
  onOpenProduct: (id: string, focus: 'top' | 'promotion') => void
  picked: boolean
  /** 상한에 도달해 더 담을 수 없음 (이미 담은 행은 해제 가능) */
  pickDisabled: boolean
  onTogglePick: (id: string) => void
  /** 담기 가능 역할(Admin/Marketer). false면 담기 버튼 미노출 (화면정의서 1.5) */
  canPick?: boolean
}

/**
 * 목록 행 (화면정의서 6.3): 순위 | 상품(매체명·상품명·상품 설명·프로모션) | 선별 사유(근거) | 담기
 * Good Fit 행은 같은 구성이되 상품명 굵기와 대비를 낮춤
 */
export function ACResultRow({ item, hasPromotion, onOpenProduct, picked, pickDisabled, onTogglePick, canPick = true }: ACResultRowProps) {
  const isGood = item.group === 'good'
  return (
    <div
      id={`ac-row-${item.id}`}
      className={`group ${AC_ROW_GRID} items-center py-5 border-t border-[hsl(var(--border))] transition-colors duration-200
        hover:bg-[hsl(var(--muted)/0.45)]`}
    >
      {/* 1 순위 */}
      <div className="pl-2 text-[13px] tabular-nums text-[hsl(var(--muted-foreground))]">
        {formatRank(item.rank)}
      </div>

      {/* 2~5 매체명 · 상품명 · 상품 설명 · 프로모션 */}
      <div className="min-w-0">
        <div className="text-[12.5px] text-[hsl(var(--muted-foreground))]">{item.mediaName}</div>
        <button
          type="button"
          onClick={() => onOpenProduct(item.id, 'top')}
          className={`block p-0 mt-[2px] bg-transparent border-none text-left cursor-pointer leading-[1.4] hover:underline underline-offset-4 decoration-1
            ${isGood ? 'text-[15px] font-medium text-[hsl(var(--foreground)/0.85)]' : 'text-[16px] font-semibold text-[hsl(var(--foreground))]'}`}
        >
          <ACProductName name={item.productName} />
        </button>
        <div className="mt-1 text-[12.5px] leading-[1.5] text-[hsl(var(--muted-foreground))]">
          {item.description}
          {hasPromotion && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => onOpenProduct(item.id, 'promotion')}
                className="p-0 bg-transparent border-none cursor-pointer text-[12.5px] font-normal text-[hsl(var(--muted-foreground))] underline underline-offset-2 decoration-1 hover:text-[hsl(var(--foreground))] transition-colors duration-200"
              >
                매체 프로모션
              </button>
            </>
          )}
        </div>
      </div>

      {/* 6 선별 사유: 결론 구절 없이 근거 한 덩어리 (첫 문장이 결론). 행의 강조는 상품명 하나 */}
      <div className="min-w-0 max-w-[50em] pr-2">
        <div className={`text-[13.5px] font-normal leading-[1.7] ${isGood ? 'text-[hsl(var(--muted-foreground)/0.85)]' : 'text-[hsl(var(--muted-foreground))]'}`}>{item.reason}</div>
      </div>

      {/* 8 담기: BudgetOpt 2.0 연계 후보로 담기 (세션 내 상태, 저장 없음) */}
      {/* 텍스트 버튼: 평소 muted → 행 hover 시 진하게 → 담으면 ✓ 담음으로 진하게 고정 */}
      <div className="flex justify-end pr-2">
        {canPick && <PickButton picked={picked} disabled={!picked && pickDisabled} onClick={() => onTogglePick(item.id)} />}
      </div>
    </div>
  )
}

/** 담기 텍스트 버튼: 평소 muted → 부모(group) hover 시 진하게 → 담으면 ✓ 담음으로 진하게 고정. 행·Top 3 카드 공용 */
function PickButton({ picked, disabled, onClick }: { picked: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={picked}
      title={disabled ? '더 담을 수 없어요' : undefined}
      className={`inline-flex items-center gap-1 p-0 bg-transparent border-none cursor-pointer text-[13px] whitespace-nowrap transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed
        ${picked
          ? 'font-semibold text-[hsl(var(--foreground))]'
          : 'font-medium text-[hsl(var(--muted-foreground))] group-hover:text-[hsl(var(--foreground))]'}`}
    >
      {picked ? <Check size={14} /> : <Plus size={14} />}
      {picked ? '담음' : '담기'}
    </button>
  )
}

/**
 * Best Fit Top 3 카드 (화면정의서 6.3): 행과 같은 정보를 카드로. 검색·필터가 없을 때만 목록 위에 표시하고,
 * 카드로 보인 상품은 목록에 다시 나오지 않음. 그린 없음(무채색 카드)
 */
export function ACResultTopCard({ item, hasPromotion, onOpenProduct, picked, pickDisabled, onTogglePick, canPick = true }: ACResultRowProps) {
  const isFirst = item.group === 'best' && item.rank === 1
  return (
    <div
      id={`ac-row-${item.id}`}
      onClick={e => { if ((e.target as HTMLElement).closest('button, a')) return; onOpenProduct(item.id, 'top') }}
      className={`group cursor-pointer min-w-0 flex flex-col rounded-xl border border-[hsl(var(--border))] p-5 transition-colors duration-200 hover:bg-[hsl(var(--muted)/0.45)]
        ${isFirst ? 'bg-[hsl(var(--muted)/0.45)]' : 'bg-[hsl(var(--card))]'}`}
    >
      {/* 종합 적합도 1위 카드는 hover 상태 배경을 기본으로 둬 포인트(색 강조 없이 면으로만) */}
      <div className="flex items-baseline gap-1.5 text-[13px] font-semibold tabular-nums text-[hsl(var(--foreground))]">
        <span className="text-[12px] text-[hsl(var(--muted-foreground))]">순위</span>
        {formatRank(item.rank)}
      </div>
      <div className="mt-3 text-[12.5px] text-[hsl(var(--muted-foreground))]">{item.mediaName}</div>
      <button
        type="button"
        onClick={() => onOpenProduct(item.id, 'top')}
        className={`block p-0 mt-[2px] bg-transparent border-none text-left cursor-pointer text-[16px] font-semibold leading-[1.4] text-[hsl(var(--foreground))]`}
      >
        {/* 종합 적합도 1위: Reach Caster 스코어카드 값과 같은 그린 하단 바(차트 1위 그린 막대와 같은 신호) */}
        {isFirst
          ? <span className="pb-[2px] border-b-[3px] border-[hsl(var(--bo-accent))] [box-decoration-break:clone]"><ACProductName name={item.productName} /></span>
          : <ACProductName name={item.productName} />}
      </button>
      <div className="mt-1 text-[12.5px] leading-[1.5] text-[hsl(var(--muted-foreground))]">
        {item.description}
        {hasPromotion && (
          <>
            {' · '}
            <button
              type="button"
              onClick={() => onOpenProduct(item.id, 'promotion')}
              className="p-0 bg-transparent border-none cursor-pointer text-[12.5px] font-normal text-[hsl(var(--muted-foreground))] underline underline-offset-2 decoration-1 hover:text-[hsl(var(--foreground))] transition-colors duration-200"
            >
              매체 프로모션
            </button>
          </>
        )}
      </div>
      <div className="mt-4 pt-4 border-t border-[hsl(var(--border))]">
        <div className="text-[13.5px] leading-[1.7] text-[hsl(var(--muted-foreground))]">{item.reason}</div>
      </div>
      <div className="mt-auto pt-4 flex justify-end">
        {canPick && <PickButton picked={picked} disabled={!picked && pickDisabled} onClick={() => onTogglePick(item.id)} />}
      </div>
    </div>
  )
}
