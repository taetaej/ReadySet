// 큐레이션 복제 프리필 (목록 정의서 8.1, 생성 정의서 7.3). 목록·결과 화면의 [복제]가 모두 이 함수를 씀
import { ACCreatePrefill, ACCuration, PURPOSE_ORDER } from './types'

/**
 * 원본 큐레이션의 입력을 그대로 복사한 프리필.
 * - 큐레이션명 앞에 "(복제) " 접두(50자 초과분은 생성 화면에서 잘림)
 * - 캠페인 기간만 비움
 * - 캠페인 설명 첨부 파일과 Step 2(속성·특성·뺀 특성·반영 여부)는 원본 그대로 복사. 생성 화면은 다시 분석하지 않음
 */
export function buildDuplicatePrefill(curation: ACCuration): ACCreatePrefill {
  const step2 = curation.step2
  return {
    name: `(복제) ${curation.name}`,
    description: curation.description,
    contextFile: curation.contextFile ?? null,
    industryMode: curation.industryMode,
    brand: curation.brand,
    industry: curation.industry,
    purposes: PURPOSE_ORDER.filter(p => curation.purposes.includes(p)),
    conditions: step2?.conditions.map(c => ({ ...c, values: [...c.values] })) ?? [],
    traits: [...(step2?.traits ?? [])],
    excludedTraits: [...(step2?.excludedTraits ?? [])],
    traitsApplied: step2?.traitsApplied ?? true,
    spinxFoundCount: step2?.spinxFoundCount ?? 0
  }
}
