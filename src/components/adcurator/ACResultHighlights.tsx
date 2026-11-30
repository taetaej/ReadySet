import { ACProductName } from './ACProductName'
import type { ACAltCard, ACCurationResult, ACResultItem } from './resultTypes'

const ALT_LABELS: Record<ACAltCard['kind'], { en: string; ko: string }> = {
  allRounder: { en: 'All-Rounder', ko: '어느 하나 빠지지 않는' },
  industryFavorite: { en: 'Industry Favorite', ko: '같은 업종에서 많이 쓴' },
  newTry: { en: 'New Try', ko: '새롭게 시도해 볼 만한' }
}

interface ACResultHighlightsProps {
  result: ACCurationResult
  /** 카드 hover 시 그 매체·상품 id (차트 막대 연결), 벗어나면 null */
  onHoverItem?: (id: string | null) => void
}

/**
 * Curation Highlights (화면정의서 4장)
 * 카드 3장 고정(All-Rounder → Industry Favorite → New Try): 순위(목록·차트)와 다른 관점의 추천. 모두 목록 1위와 다른 상품.
 * 세로로 쌓은 가로형 카드, 세 장 같은 무게(강조 배경 없음). hover·클릭 동작 없음(정적 요약).
 * 대안 카드 선정은 resultUtils.selectAltCards (4.3)
 * Best Fit 개수는 목록 헤더에서 보여 줌
 */
export function ACResultHighlights({ result, onHoverItem }: ACResultHighlightsProps) {
  const byId = new Map(result.items.map(i => [i.id, i]))
  const alts = result.altCards.filter(c => byId.has(c.itemId))

  return (
    <div className="flex flex-col min-w-0">
      {/* 헤더: 우측 차트와 같은 제목 위계 */}
      <div className="mb-5">
        <h3 className="text-[20px] font-medium leading-[28px] font-[Paperlogy,sans-serif] m-0 text-[hsl(var(--foreground))]">Curation Highlights</h3>
      </div>

      {/* 세로 스택: 카드 1장 = 가로로 긴 한 줄 (좌 라벨 · 우 매체·상품) */}
      {/* 카드 묶음 높이 300px 고정 (오른쪽 차트+해석이 이 높이를 따름, 5.5). 카드 3장이 높이를 나눠 가짐 */}
      <div className="flex flex-col gap-3 h-[300px]">

        {alts.map(card => {
          const label = ALT_LABELS[card.kind]
          return (
            <ProductTile
              key={`${card.kind}-${card.itemId}`}
              item={byId.get(card.itemId)!}
              title={label.en}
              subtitle={label.ko}
              onHover={onHoverItem}
            />
          )
        })}
      </div>
    </div>
  )
}

interface ProductTileProps {
  item: ACResultItem
  title: string
  subtitle: string
  highlighted?: boolean
  onHover?: (id: string | null) => void
}

/** 가로형 카드: 좌 라벨(제목·부제) | 우 매체명 → 상품명 */
function ProductTile({ item, title, subtitle, highlighted, onHover }: ProductTileProps) {
  return (
    <div
      onMouseEnter={() => onHover?.(item.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`flex-1 min-h-0 min-w-0 overflow-hidden rounded-xl border border-[hsl(var(--border))] px-5 py-4 grid grid-cols-[148px_minmax(0,1fr)] items-center gap-x-5
        ${highlighted ? 'bg-[hsl(var(--muted))]' : 'bg-[hsl(var(--card))]'} transition-colors duration-200 hover:bg-[hsl(var(--muted)/0.45)]`}
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-[hsl(var(--foreground))] font-[Paperlogy,sans-serif] line-clamp-2">{title}</div>
        <div className="text-[11.5px] text-[hsl(var(--muted-foreground))] mt-[2px] line-clamp-2">{subtitle}</div>
      </div>
      <div className="min-w-0">
        <div className="text-[12px] text-[hsl(var(--muted-foreground))] truncate">{item.mediaName}</div>
        <div className="mt-[2px] text-[17px] font-bold leading-[1.5] text-[hsl(var(--foreground))] font-[Paperlogy,sans-serif] line-clamp-2">
          <ACProductName name={item.productName} />
        </div>
      </div>
    </div>
  )
}
