import { describe, it, expect } from 'vitest'
import { buildBriefing, watchTargets, canWatchScenario, POLICY } from './briefing'
import { PEOPLE } from './briefingData'
import { findScenario, visibleScenarios } from './withsetData'
describe('홈 브리핑', () => {
  it('임직원: 3~5장이고 Slot당 · 유형당 상한을 지킨다', () => {
    const b = buildBriefing('internal')
    expect(b.cards.length).toBeGreaterThanOrEqual(3)
    expect(b.cards.length).toBeLessThanOrEqual(POLICY.maxCards)
    expect(b.cards.filter(c => c.kind === 'review').length).toBeLessThanOrEqual(1)
    const per: Record<string, number> = {}
    b.cards.forEach(c => c.slotIds.forEach(s => { per[s] = (per[s] ?? 0) + 1 }))
    Object.values(per).forEach(n => expect(n).toBeLessThanOrEqual(POLICY.cardsPerSlot))
  })
  it('외부: 매체 소식 카드가 없고 다른 광고주 시나리오가 보이지 않는다', () => {
    const b = buildBriefing('external')
    expect(b.cards.some(c => c.kind === 'promo')).toBe(false)
    expect(b.cards.length).toBeGreaterThanOrEqual(3)
    visibleScenarios('external').forEach(s => expect(s.slotId).toBe('SLT001'))
  })
  it('다른 사람의 Private 시나리오는 지켜볼 수 없어 일시정지된다', () => {
    const t = watchTargets('internal')
    expect(t.paused.map(s => s.id)).toContain('S-209')
    expect(canWatchScenario(findScenario('S-209')!, PEOPLE.internal)).toBe(false)
  })
  it('외부 사용자는 Internal 시나리오를 지켜볼 수 없다 (임시 정책)', () => {
    expect(canWatchScenario(findScenario('S-203')!, PEOPLE.external)).toBe(false)
  })
})
