import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { AC_ATTRIBUTE_CATALOG } from './sampleData'

interface ACAddCriteriaDialogProps {
  /** 지금 표에 있는 속성 id. 다이얼로그를 열면 체크된 상태로 표시 */
  selectedIds: string[]
  /** 확인 시 체크된 속성 id 전체 (체크 해제한 속성은 표에서 삭제) */
  onConfirm: (ids: string[]) => void
  onClose: () => void
}

/**
 * 속성 선택: 표에 있는 속성은 체크된 상태로 열리고, 체크·해제 후 [확인]으로 표에 반영 (BudgetOpt 2.0 "매체 및 상품 선택"과 같은 방식).
 * 특성은 캠페인 설명에서만 들어오므로 목록에 없음 (정의서 4.5)
 */
export function ACAddCriteriaDialog({ selectedIds, onConfirm, onClose }: ACAddCriteriaDialogProps) {
  const [pickedIds, setPickedIds] = useState<string[]>(selectedIds)
  const [searchQuery, setSearchQuery] = useState('')
  // 기준 이름·설명·항목 값·관련 키워드 부분 일치 (대소문자 무시, 앞뒤 공백 트리밍, 실시간)
  const term = searchQuery.trim().toLowerCase()
  const left = AC_ATTRIBUTE_CATALOG.filter(c => !term || [c.label, c.description, ...c.values, ...c.keys].some(x => x.toLowerCase().includes(term)))

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const toggleCriterion = (id: string) => setPickedIds(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]))

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div
        className="dialog-content dialog-md flex flex-col overflow-hidden max-h-[80vh] font-[Paperlogy,sans-serif]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ac-add-criteria-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="dialog-header">
          <h3 id="ac-add-criteria-title" className="dialog-title">속성 선택</h3>
          <p className="dialog-description">선별에 쓸 속성을 선택하세요. 선택을 해제한 속성은 표에서 삭제됩니다.</p>
          <div className="relative mt-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="기준명 검색"
              className="input w-full pl-9"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar border-t border-[hsl(var(--border))]">
          {left.length === 0 && (
            <div className="py-10 text-center text-sm text-[hsl(var(--muted-foreground))]">
              검색 결과가 없습니다.
            </div>
          )}
          {left.length > 0 && (
              <div className="pt-1">
                {left.map(c => (
                  <label key={c.id} className="flex items-start gap-2.5 py-3 border-b border-[hsl(var(--border))] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pickedIds.includes(c.id)}
                      onChange={() => toggleCriterion(c.id)}
                      className="w-4 h-4 mt-0.5 cursor-pointer accent-[hsl(var(--primary))]"
                    />
                    <span>
                      <span className="block text-sm">{c.label}</span>
                      <span className="block mt-0.5 text-xs text-[hsl(var(--muted-foreground))]">{c.description}</span>
                    </span>
                  </label>
                ))}
              </div>
          )}
        </div>

        <div className="dialog-footer">
          {/* BudgetOpt 2.0 "매체 및 상품 선택"과 같은 하단 구성. 속성은 선택 사항이라 0개도 확인 가능 */}
          <button type="button" onClick={() => setPickedIds([])} className="btn btn-ghost btn-md mr-auto">초기화</button>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-md">취소</button>
          <button type="button" onClick={() => onConfirm(pickedIds)} className="btn btn-primary btn-md">
            확인 ({pickedIds.length}개 선택)
          </button>
        </div>
      </div>
    </div>
  )
}
