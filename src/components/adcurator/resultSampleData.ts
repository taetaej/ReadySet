// Ad Curator 큐레이션 결과 샘플 데이터 (데이터사이언티스트 결과 연동 전 화면 확인용)
// - 매체명·상품명은 BudgetOpt 2.0 카탈로그(boMediaData)의 실제 표기를 씀
// - 상품 설명·결론 구절·근거·점수·순위는 설명을 위한 예시 값임 (실제 데이터 아님)
// - 변형 A~D로 화면 분기를 확인함 (design.md "샘플 데이터")
import { boMediaData } from '../budgetoptimizer/constants'
import { sampleACCurations } from './sampleData'
import type { ACCuration, ACPurpose } from './types'
import { classifyFit, selectAltCards, topPercent, type ACFitProfile } from './resultUtils'
import type {
  ACAltCard,
  ACAppliedCondition,
  ACAppliedTrait,
  ACAttributeKey,
  ACCurationResult,
  ACEvalAxis,
  ACFitGroup,
  ACProductAttributes,
  ACPromotion,
  ACResultItem
} from './resultTypes'

// ---------- 상품 원천 (매체, 상품명, 상품 설명) ----------

type ProductSeed = [media: string, product: string, description: string]

const PRODUCTS: ProductSeed[] = [
  // Best Fit 후보 0~23
  ['kakao 모먼트', '카카오톡비즈보드_전환_카카오톡채널_CPA', '카카오톡 채팅 목록 최상단 배너'],
  ['NAVER 성과형 DA', '웹사이트 전환_네이버 메인_CPC', '네이버 메인 노출 성과형 디스플레이'],
  ['Google Ads', '건너뛸 수 없는 인스트림 광고_CPM', 'YouTube 영상 시청 중 건너뛸 수 없는 광고'],
  ['Meta', '경매_트래픽_랜딩 페이지 조회수 극대화_facebook', '페이스북 피드에서 랜딩 페이지로 연결'],
  ['TikTok', '웹사이트 전환_전환_TikTok_동영상', '틱톡 추천 피드 사이 세로형 영상'],
  ['Google Ads', '퍼포먼스 맥스 캠페인_CPA', '검색·YouTube·디스플레이 통합 노출'],
  ['NAVER 성과형 DA', '쇼핑 프로모션_쇼핑 영역_CPC', '네이버 쇼핑 검색 결과 상품 노출'],
  ['kakao 모먼트', '디스플레이_전환_픽셀&SDK_CPC', '카카오 서비스 전반 디스플레이 지면'],
  ['Meta', '경매_판매_전환값 극대화_instagram', '인스타그램 피드·스토리 쇼핑 광고'],
  ['Google Ads', '디맨드젠 동영상 광고_CPA', 'YouTube·Discover 피드 영상 광고'],
  ['NAVER 보장형 DA', 'M_메인_스마트채널_배너_동영상_확장형_CPM', '네이버 모바일 메인 상단 확장형 영상'],
  ['TikTok', '판매_전환_Pangle&TikTok_카탈로그 애즈', '틱톡·팽글 지면 카탈로그 상품 노출'],
  ['kakao 모먼트', '상품 카탈로그_전환_CPC', '카카오 지면 상품 카탈로그 노출'],
  ['Meta', '경매_트래픽_링크 클릭수 극대화_facebook&instagram', '페이스북·인스타그램 피드 링크 광고'],
  ['Google Ads', '반응형 디스플레이 광고_CPA', 'Google 디스플레이 네트워크 배너'],
  ['NAVER 성과형 DA', '카탈로그 판매_네이버 메인_CPC', '네이버 메인 카탈로그 상품 노출'],
  ['Targetpick', 'TargetPick Video', '제휴 앱 지면 동영상 광고'],
  ['SMR', '콘텐츠 타겟팅', '방송 클립 영상 앞 콘텐츠 타겟 광고'],
  ['Google Ads', '범퍼애드_CPM', 'YouTube 영상 앞 6초 범퍼 광고'],
  ['NAVER 보장형 DA', 'M_브랜드검색_라이트형(신)_검색_이미지_썸네일형_CPT', '네이버 모바일 브랜드 검색 결과 상단'],
  ['kakao 모먼트', '동영상_조회_CPV', '카카오 서비스 지면 동영상 광고'],
  ['Meta', '경매_인지도_ThruPlay 조회 극대화_facebook&instagram', '페이스북·인스타그램 릴스 영상 광고'],
  ['TikTok', '트래픽_랜딩 페이지 조회_TikTok_동영상', '틱톡 피드 영상에서 랜딩 페이지 연결'],
  ['kakao 모먼트', '카카오톡 비즈보드 채팅탭 CPT', '카카오톡 채팅탭 상단 기간 보장 배너'],
  // Good Fit 후보 24~49
  ['NAVER 성과형 DA', '인지도 및 트래픽_밴드_CPC', '네이버 밴드 피드 사이 배너'],
  ['NAVER 성과형 DA', '웹사이트 전환_스마트채널 (패밀리 매체)_CPC', '네이버 패밀리 매체 상단 띠배너'],
  ['Google Ads', '일반 디스플레이 광고_CPM', 'Google 디스플레이 네트워크 이미지 배너'],
  ['Google Ads', 'CPM 마스트헤드_CPM', 'YouTube 홈 최상단 마스트헤드'],
  ['Meta', '예약_인지도_노출_instagram', '인스타그램 피드 예약형 노출'],
  ['Meta', '경매_참여_게시물 참여 극대화_facebook', '페이스북 피드 게시물 참여 광고'],
  ['TikTok', '도달_도달_TikTok_캐러셀 애즈', '틱톡 피드 캐러셀 이미지'],
  ['TikTok', '커뮤니티 상호작용_팔로워_TikTok_동영상', '틱톡 피드 팔로워 확보 영상'],
  ['kakao 모먼트', '포커스 보드_도달_CPT', '카카오 서비스 상단 포커스 보드'],
  ['kakao 모먼트', '프로필 풀뷰_도달_CPT', '카카오톡 프로필 전면 노출'],
  ['NAVER 보장형 DA', 'P_메인_타임보드(신)_배너_이미지형(신)_CPT', '네이버 PC 메인 타임보드 배너'],
  ['NAVER 보장형 DA', 'M_웹툰_빅배너_통합(신)_배너_이미지형_CPM', '네이버 웹툰 하단 빅배너'],
  ['SMR', '랜덤 CPM', '방송 클립 영상 앞 랜덤 노출'],
  ['SMR', 'SMR Live', '방송 실시간 시청 중 영상 광고'],
  ['Targetpick', 'TargetPick 스플래시', '제휴 앱 실행 시 전면 스플래시'],
  ['Targetpick', 'TargetPick (띠배너)', '제휴 앱 하단 띠배너'],
  ['Google Ads', '앱 설치 캠페인_CPA', 'Google 검색·Play·YouTube 앱 설치'],
  ['Meta', '경매_앱 홍보_앱 설치수 극대화_instagram', '인스타그램 피드 앱 설치 광고'],
  ['NAVER 성과형 DA', '참여 유도_피드 영역_CPC', '네이버 피드 영역 참여형 광고'],
  ['Google Ads', '트루뷰 포 리치_CPM', 'YouTube 건너뛸 수 있는 도달형 영상'],
  ['TikTok', '동영상 조회_6초 조회수_TikTok_동영상', '틱톡 피드 6초 조회 영상'],
  ['NAVER 보장형 DA', 'M_스노우_스플래시(CPM)_배너_이미지형(신)_CPM', '스노우 앱 실행 시 스플래시'],
  ['kakao 모먼트', '디스플레이_방문_CPM', '카카오 서비스 전반 방문형 배너'],
  ['Meta', '경매_인지도_일일 고유 도달 극대화_facebook', '페이스북 피드 일일 도달 광고'],
  ['NAVER 성과형 DA', '동영상 조회_피드 영역_CPV', '네이버 피드 영역 동영상'],
  ['Google Ads', '인피드 동영상 광고_CPV', 'YouTube 검색·관련 영상 목록 노출']
]

// ---------- 상품 팝업 설명 (PRODUCTS와 같은 순서, 매체·지면 포함 한 문장 50자 내외) ----------

const DETAILS: string[] = [
  '카카오톡 채팅 목록 맨 위에 배너를 띄워 채널 친구 추가 같은 전환을 이끄는 광고 상품입니다.',
  '네이버 앱 첫 화면에 이미지로 노출되어 웹사이트 방문과 구매 같은 전환을 이끄는 광고 상품입니다.',
  '유튜브 영상을 보는 중에 건너뛸 수 없게 나와 메시지를 끝까지 전하는 광고 상품입니다.',
  '페이스북 피드에 노출되어 광고를 누른 사람을 브랜드 페이지로 데려오는 광고 상품입니다.',
  '틱톡 추천 피드 사이에 세로 영상으로 나와 웹사이트에서의 구매를 이끄는 광고 상품입니다.',
  '구글 검색과 유튜브, 제휴 사이트에 한 번에 노출되어 구매 같은 전환을 이끄는 광고 상품입니다.',
  '네이버 쇼핑 검색 결과에 상품이 노출되어 구매 직전의 고객에게 닿는 광고 상품입니다.',
  '카카오톡과 다음 등 카카오 서비스 곳곳에 배너로 노출되어 전환을 이끄는 광고 상품입니다.',
  '인스타그램 피드와 스토리에 상품을 보여 주어 구매 금액이 커지도록 이끄는 광고 상품입니다.',
  '유튜브 홈과 쇼츠, 디스커버 피드에 영상으로 노출되어 전환을 이끄는 광고 상품입니다.',
  '네이버 앱 첫 화면 위쪽에 영상이 펼쳐지며 정해진 만큼 노출이 보장되는 광고 상품입니다.',
  '틱톡과 제휴 앱 화면에 등록한 상품들을 자동으로 보여 주어 구매를 이끄는 광고 상품입니다.',
  '카카오 서비스 화면에 등록한 상품들을 자동으로 보여 주어 쇼핑 구매를 이끄는 광고 상품입니다.',
  '페이스북과 인스타그램 피드에 노출되어 링크를 누르는 사람을 많이 모으는 광고 상품입니다.',
  '구글 제휴 사이트와 앱의 배너 자리에 소재가 자동으로 맞춰 노출되는 광고 상품입니다.',
  '네이버 앱 첫 화면에 등록한 상품들을 보여 주어 쇼핑몰 방문과 구매를 이끄는 광고 상품입니다.',
  '여러 제휴 모바일 앱 화면에 영상으로 노출되어 앱 이용자에게 브랜드를 알리는 광고 상품입니다.',
  '방송사 클립 영상 앞에 시청 중인 콘텐츠에 맞춰 영상으로 노출되는 광고 상품입니다.',
  '유튜브 영상 시작 전에 건너뛸 수 없는 아주 짧은 영상으로 브랜드를 각인하는 광고 상품입니다.',
  '네이버 모바일에서 브랜드명을 검색하면 결과 맨 위에 크게 노출되는 광고 상품입니다.',
  '카카오톡과 다음 등 카카오 서비스 화면에 영상으로 노출되어 영상 시청을 이끄는 광고 상품입니다.',
  '페이스북과 인스타그램의 릴스와 피드에 영상으로 나와 끝까지 보도록 이끄는 광고 상품입니다.',
  '틱톡 피드의 영상에서 바로 브랜드 페이지로 이어져 방문을 모으는 광고 상품입니다.',
  '카카오톡 채팅탭 맨 위에 정해진 기간 동안 배너가 빠짐없이 노출되는 광고 상품입니다.',
  '네이버 밴드 피드 사이에 배너로 노출되어 브랜드 인지와 방문을 함께 이끄는 광고 상품입니다.',
  '네이버 패밀리 서비스 상단 배너 자리에 노출되어 웹사이트에서의 구매를 이끄는 광고 상품입니다.',
  '구글 제휴 사이트와 앱의 배너 자리에 이미지로 노출되어 브랜드를 넓게 알리는 광고 상품입니다.',
  '유튜브 홈 화면 맨 위에 하루 동안 크게 노출되어 짧은 기간에 넓게 알리는 광고 상품입니다.',
  '인스타그램 피드에 미리 예약한 만큼 빠짐없이 노출되어 브랜드를 알리는 광고 상품입니다.',
  '페이스북 피드에 노출되어 좋아요와 댓글 같은 게시물 반응을 모으는 광고 상품입니다.',
  '틱톡 피드에 여러 장의 이미지를 넘겨 보는 형태로 노출되어 많은 사람에게 닿는 광고 상품입니다.',
  '틱톡 피드에 영상으로 노출되어 브랜드 계정의 팔로워를 늘리도록 이끄는 광고 상품입니다.',
  '카카오톡과 다음 서비스 위쪽 큰 보드 자리에 정해진 기간 동안 노출되는 광고 상품입니다.',
  '카카오톡에서 친구 프로필을 열면 화면 전체에 노출되어 브랜드를 각인하는 광고 상품입니다.',
  '네이버 PC 첫 화면의 큰 배너 자리에 정해진 시간대 동안 노출되는 광고 상품입니다.',
  '네이버 웹툰 화면 아래쪽 큰 배너 자리에 이미지로 노출되어 웹툰 독자에게 닿는 광고 상품입니다.',
  '방송사 클립 영상 앞에 영상으로 노출되어 다양한 시청자에게 폭넓게 닿는 광고 상품입니다.',
  '방송을 실시간으로 보는 화면에 영상으로 노출되어 생방송 시청자에게 닿는 광고 상품입니다.',
  '제휴 모바일 앱을 여는 순간 화면 전체에 노출되어 강한 첫인상을 남기는 광고 상품입니다.',
  '제휴 모바일 앱 화면 아래쪽 띠배너 자리에 노출되어 앱 이용자에게 꾸준히 닿는 광고 상품입니다.',
  '구글 검색과 플레이 스토어, 유튜브에 노출되어 앱 설치를 이끄는 광고 상품입니다.',
  '인스타그램 피드에 노출되어 광고를 본 사람이 앱을 설치하도록 이끄는 광고 상품입니다.',
  '네이버 피드 사이에 노출되어 이벤트 참여와 반응을 모으도록 이끄는 광고 상품입니다.',
  '유튜브 영상에 건너뛸 수 있는 영상으로 나와 많은 사람에게 넓게 닿는 광고 상품입니다.',
  '틱톡 피드에 영상으로 노출되어 영상을 일정 시간 이상 보도록 이끄는 광고 상품입니다.',
  '스노우 앱을 여는 순간 화면 전체에 이미지로 노출되어 첫인상을 남기는 광고 상품입니다.',
  '카카오톡과 다음 등 카카오 서비스 전반에 배너로 노출되어 방문을 늘리는 광고 상품입니다.',
  '페이스북 피드에 노출되어 하루 동안 닿는 사람 수를 최대한 늘리도록 이끄는 광고 상품입니다.',
  '네이버 피드 사이에 영상으로 노출되어 브랜드 영상의 시청을 이끄는 광고 상품입니다.',
  '유튜브 검색 결과와 관련 영상 목록에 노출되어 영상 시청을 이끄는 광고 상품입니다.'
]

// ---------- Best Fit 결론 구절·근거 (placeholder: {업종} {목적} {시기}) ----------

/**
 * Best Fit 선별 이유 (화면정의서 6.3.2): ① 이 캠페인에 찰떡인 이유(캠페인 입력 ↔ 상품 성질) → ② 적합도를 끌어올린 평가 축 + 근거 라벨.
 * 100~120자, 해요체. 그룹·순위 표현 없음. headline은 데이터 호환용(화면 미사용)
 */
const BEST_TEXTS: [headline: string, reason: string][] = [
  ['{업종} 캠페인에서 가장 꾸준히 선택됐어요', '카카오톡 채팅 목록 맨 위에 바로 보이는 즉시 노출형이라 {시기} 짧은 런칭에 잘 맞아요. {목적} 효율 평가도 높은데, 효율 등급이 높고 단가는 내려가는 추세라 같은 예산으로 성과를 더 모을 수 있어요.'],
  ['네이버 메인 지면에 넓게 닿아요', '네이버 앱 첫 화면에 하루에도 여러 번 보여서, {목적} 목적의 {업종} 캠페인을 넓게 알리기 좋아요. 같은 업종에서 집행한 경험이 많아 업종 적합 평가가 높고, 처음 써도 운영이 안정적이에요.'],
  ['{업종} 업종에서 많이 쓰인 영상 상품이에요', '건너뛸 수 없게 나오는 영상이라 {시기} 런칭 메시지를 끝까지 전하기 좋아요. 규모 등급이 대형인 일상 앱이라 도달 규모 평가가 높고, 같은 사람에게도 여러 번 반복해서 닿을 수 있어요.'],
  ['이번 캠페인에 넓게 닿는 상품이에요', '누르면 브랜드 페이지로 바로 이어지는 피드 상품이라 {시기} 신제품을 자세히 소개하기 좋아요. {업종} 업종 집행 경험이 많고 효율 등급도 높아 집행 경험 평가가 높으니, 처음 써도 안정적이에요.'],
  ['숏폼 영상으로 젊은 층에 빠르게 닿아요', '추천 피드 사이에 세로 영상으로 보여서, 젊은 층에게 {시기} 신제품을 빠르게 알리기 좋아요. 매일 여는 습관·스낵형 매체라 사용 추세 평가가 높고, 같은 사람에게 반복해서 노출하기도 쉬워요.'],
  ['여러 지면을 한 번에 묶어 운영해요', '검색과 유튜브에 한 번에 보여서, {목적} 목적의 캠페인을 예산을 따로 나누지 않고 여러 지면에서 운영할 수 있어요. 효율 등급이 높은 가성비형이라 {목적} 효율 평가도 꽤 높은 편이에요.'],
  ['구매를 앞둔 사람에게 바로 닿아요', '네이버 쇼핑 검색 결과에 보여서 구매를 앞둔 사람에게 바로 닿고, {목적} 목적의 {업종} 캠페인에 잘 맞아요. 목적·유틸리티형 매체에 효율 등급도 높아 {목적} 효율 평가가 높고, 관심이 구매로 잘 이어져요.'],
  ['카카오 지면 전반에 고르게 닿아요', '카카오 곳곳에 보이는 배너라 {시기} 런칭 기간 내내 {업종} 고객에게 반복해서 닿기 좋아요. 매일 마주치는 생활 장악형 대형 매체라 도달 규모 평가가 높고, 같은 사람에게 하루에도 여러 번 보여요.'],
  ['인스타그램 쇼핑 흐름에 잘 맞아요', '인스타그램 피드와 스토리에서 상품을 보고 바로 구매로 넘어가서, {목적} 목적의 {업종} 캠페인에 잘 맞아요. 같은 업종 집행 경험이 많고 코어 유저도 있어 업종 적합 평가가 높은 편이에요.'],
  ['피드 영상으로 관심층을 넓혀 줘요', '유튜브 홈과 쇼츠를 둘러보는 사람에게 보이는 피드 영상이라 {업종} 관심층을 넓히기 좋아요. 규모 등급이 대형인 일상 앱이라 사용 추세 평가가 높고, 짧은 기간에도 많은 사람에게 넓게 닿아요.'],
  ['모바일 메인에서 존재감을 키워 줘요', '네이버 앱 첫 화면 위쪽에 크게 보여서 {시기} 런칭 첫 주에 신제품을 알리기 좋아요. 생활 장악형 대형 매체라 도달 규모 평가가 높고, 노출량이 예측 가능해 노출 계획을 세우기 쉬워요.'],
  ['상품 카탈로그를 그대로 보여 줘요', '등록한 상품이 틱톡과 제휴 앱에 소재로 자동으로 보여서, {목적} 목적의 캠페인에 상품이 많을 때 잘 맞아요. 효율 등급이 높은 가성비형이라 {목적} 효율 평가도 높고, 소재를 따로 만들 필요도 없어요.'],
  ['카카오 지면에서 상품을 바로 보여 줘요', '카카오 곳곳에 상품을 보여 주는 쇼핑 상품이라, 구매를 망설이는 {업종} 고객을 다시 붙잡기 좋아요. 같은 업종 집행 경험이 많고 효율 등급도 높아 집행 경험 평가가 높고, 운영 사례도 충분해요.'],
  ['피드에서 랜딩 클릭을 모으기 좋아요', '페이스북과 인스타그램 피드에 함께 보여서 {시기} 프로모션 페이지로 방문을 모으기 좋아요. 효율 등급이 높고 단가는 내려가는 추세라 {목적} 효율 평가가 높고, 같은 예산으로 방문을 더 모을 수 있어요.'],
  ['배너로 넓은 지면에 꾸준히 닿아요', '제휴 사이트와 앱에 보이는 배너라 {시기} 런칭 기간 내내 브랜드를 꾸준히 보여 주기 좋아요. 단가 등급이 저렴한 물량형이라 도달 규모 평가가 높고, 적은 예산으로도 많은 사람에게 넓게 닿아요.'],
  ['네이버 메인에서 상품을 바로 보여 줘요', '네이버 앱 첫 화면에 상품이 바로 보여서, {목적} 목적의 {업종} 캠페인에서 관심이 구매로 이어지기 좋아요. 생활 장악형 매체에 효율 등급도 높아 사용 추세 평가가 높고, 업종 쓰임도 늘고 있어요.'],
  ['제휴 앱 사용자에게 영상으로 닿아요', '제휴 앱에서 보이는 영상이라, 주요 매체로 닿기 어려운 사람에게 {시기} 런칭을 알리기 좋아요. 단가 등급이 저렴한 습관·스낵형 매체라 도달 규모 평가가 높고, 보조 매체로 함께 쓰기 좋아요.'],
  ['방송 클립 시청자를 골라 닿을 수 있어요', '방송사 클립 영상 앞에 보여서, {업종}에 관심 있는 시청자에게 영상을 보여 주기 좋아요. 몰입·콘텐츠형 매체에 코어 유저도 있어 업종 적합 평가가 높고, 브랜드 신뢰를 쌓기에도 좋아요.'],
  ['6초 영상으로 짧고 강하게 기억돼요', '영상 시작 전에 건너뛸 수 없는 6초 영상이라 {시기} 런칭 메시지를 짧게 반복해 남기기 좋아요. 규모 등급이 대형인 일상 앱이라 도달 규모 평가가 높고, 같은 사람에게 여러 번 닿아요.'],
  ['브랜드를 찾는 사람에게 정확히 닿아요', '검색 결과 맨 위에 크게 보여서, {시기} 런칭 이후 늘어나는 브랜드 검색을 맞이하기 좋아요. 목적·유틸리티형 매체에 단가가 유지 추세라 업종 적합 평가가 높고, 비용 계획도 쉬워요.'],
  ['카카오 지면에서 영상 조회를 모아요', '카카오 곳곳에서 영상이 보여서, {업종} 영상 소재를 넓은 사람에게 보여 주기 좋아요. 효율 등급이 높은 가성비형이라 {목적} 효율 평가가 높고, 예산을 아껴 쓰면서도 조회를 모을 수 있어요.'],
  ['릴스 영상으로 시청 완료를 늘려 줘요', '릴스와 피드에 짧은 세로 영상으로 보여서 {시기} 런칭 메시지를 빠르게 전하기 좋아요. 습관·스낵형 매체에 효율 등급도 높아 사용 추세 평가가 높고, 영상을 끝까지 보는 사람도 많은 편이에요.'],
  ['틱톡 영상에서 랜딩 방문을 모아요', '영상에서 바로 페이지로 이어지는 숏폼이라, 젊은 층의 방문을 {시기} 신제품 페이지로 모으기 좋아요. 단가가 내려가는 추세인 일상 앱이라 사용 추세 평가가 높고, 방문을 모으기에도 좋아요.'],
  ['카카오톡 채팅탭 상단을 기간으로 잡아요', '채팅탭 맨 위에 기간 동안 빠짐없이 보이는 기간형이라, {시기} 런칭 기간에 노출 공백 없이 알리기 좋아요. 생활 장악형 대형 매체라 도달 규모 평가가 높고, 거의 모든 이용자에게 닿아요.']
]

// ---------- BudgetOpt 2.0 연계 전달 판별 (샘플) ----------
// 실제로는 BudgetOpt 2.0 매체 카탈로그·업종×KPI 모델 학습 현황에서 받음.
// 샘플은 어느 큐레이션이든 목록 위쪽 몇 개만 담아도 두 제외 케이스가 보이도록 Best Fit 순위로 정함

/** 미지원 매체로 둘 Best Fit 순위 */
const BO_UNSUPPORTED_RANKS = [3]
/** KPI별로 학습 결과가 없는 Best Fit 순위 */
const BO_NO_MODEL_RANKS: Record<string, number[]> = {
  impression: [2],
  click: [4],
  view: [2, 4],
  reach: [4, 5]
}

// ---------- 변형 정의 ----------

type Variant = 'A' | 'B' | 'C' | 'D'

/** 샘플 큐레이션 id → 변형 */
const VARIANT_BY_CURATION: Record<number, Variant> = { 1: 'A', 12: 'A', 3: 'B', 9: 'C', 10: 'C', 2: 'D' }

interface VariantSpec {
  bestCount: number
  goodCount: number
  totalPool: number
  fromDescription: boolean
  /** 축 id 목록 (5 또는 6개) */
  axisIds: string[]
  /** 속성 조건 (생성 Step 2 속성 카탈로그의 id·값) */
  conditions: ACAppliedCondition[]
  /** 특성 조건 (생성 Step 2 특성 카탈로그의 id) */
  traits: ACAppliedTrait[]
  /**
   * Best Fit 점수 합 모양 (1위 대비 비율). 차트 해석 유형이 변형마다 다르게 나오도록 정함
   * - head: 앞쪽 몇 개의 비율, 나머지는 tailFrom → tailTo로 고르게 낮아짐
   */
  shape: { head: number[]; tailFrom: number; tailTo: number }
  /** Good Fit 1위의 비율 (Best Fit 마지막과의 간격으로 그룹 경계가 정해짐) */
  goodFrom: number
  /** 업종 집행 건수 샘플: Best Match의 건수, 모름(null)으로 둘 Best Fit 인덱스 */
  runs: { bestMatch: number; unknown: number[] }
  insightOk: boolean
}

const VARIANTS: Record<Variant, VariantSpec> = {
  A: {
    bestCount: 24, goodCount: 26, totalPool: 214, fromDescription: true,
    axisIds: ['fit', 'kpi', 'exp', 'trend', 'reach', 'target'],
    conditions: [
      { conditionId: 'objective', values: ['전환'] },
      { conditionId: 'buy', values: ['성과형'] },
      { conditionId: 'placement', values: ['틱톡'], relaxed: true },
      { conditionId: 'format', values: ['동영상', '이미지'] },
      { conditionId: 'video', values: ['숏폼 세로형'], relaxed: true },
      { conditionId: 'device', values: ['모바일'] },
      { conditionId: 'budget', values: ['3000'] }
    ],
    traits: [{ traitId: 'launch' }, { traitId: 'experienced' }],
    // 낙차형: 상위 3개가 비슷하고 4위부터 뚝 떨어짐 + 분리형
    shape: { head: [1, 0.975, 0.955], tailFrom: 0.85, tailTo: 0.76 },
    goodFrom: 0.68,
    runs: { bestMatch: 31, unknown: [4, 9, 15] },
    insightOk: true
  },
  B: {
    bestCount: 20, goodCount: 14, totalPool: 187, fromDescription: true,
    axisIds: ['fit', 'kpi', 'exp', 'trend', 'reach', 'target'],
    conditions: [
      { conditionId: 'format', values: ['동영상'] },
      { conditionId: 'video', values: ['스킵 불가'] }
    ],
    traits: [{ traitId: 'large' }, { traitId: 'year-end' }, { traitId: 'core', relaxed: true }],
    // 독보형 + 분리형. Best Match가 업종 집행도 1위 → Industry Favorite과 같은 상품(병합 없음)
    shape: { head: [1, 0.9], tailFrom: 0.89, tailTo: 0.75 },
    goodFrom: 0.68,
    runs: { bestMatch: 140, unknown: [6] },
    insightOk: true
  },
  C: {
    bestCount: 12, goodCount: 9, totalPool: 156, fromDescription: false,
    axisIds: ['fit', 'kpi', 'exp', 'reach', 'trend'],
    conditions: [],
    traits: [],
    // 균질형 + 인접형 (Good Fit 상위도 가까움)
    shape: { head: [1], tailFrom: 0.985, tailTo: 0.9 },
    goodFrom: 0.875,
    runs: { bestMatch: 12, unknown: [2, 5] },
    insightOk: true
  },
  D: {
    bestCount: 18, goodCount: 0, totalPool: 98, fromDescription: true,
    axisIds: ['fit', 'kpi', 'exp', 'trend', 'reach', 'target'],
    conditions: [
      { conditionId: 'buy', values: ['성과형'] },
      { conditionId: 'billing', values: ['클릭 과금(CPC)', '전환 과금(CPA)'] },
      { conditionId: 'placement', values: ['네이버 메인'], exclude: true }
    ],
    traits: [{ traitId: 'value' }],
    // 완만형 + Good Fit 없음. 해석 생성 실패 예시
    shape: { head: [1], tailFrom: 0.975, tailTo: 0.72 },
    goodFrom: 0,
    runs: { bestMatch: 22, unknown: [] },
    insightOk: false
  }
}

// ---------- 유틸 ----------

/** 결정적 난수 (같은 큐레이션은 항상 같은 샘플) */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number) => Math.max(5, Math.min(99, Math.round(v)))

function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** 평가 KPI: 목적 중 전환 → 트래픽 → 조회 → 인지 우선 */
function evalKpiOf(purposes: ACPurpose[]): { label: string; metric: string } {
  if (purposes.includes('conversion')) return { label: '전환', metric: 'CPA' }
  if (purposes.includes('traffic')) return { label: '클릭', metric: 'CPC' }
  if (purposes.includes('view')) return { label: '조회', metric: 'CPV' }
  return { label: '도달', metric: 'CPM' }
}

function axesOf(ids: string[], kpiLabel: string): ACEvalAxis[] {
  const names: Record<string, string> = {
    fit: '업종 적합', kpi: `${kpiLabel} 효율`, exp: '집행 경험', trend: '사용 추세', reach: '도달 규모', target: '타겟 정밀도'
  }
  return ids.map(id => ({ id, name: names[id] }))
}

// ---------- 상품 속성 (상품명 기반 예시 값) ----------

const BILLING_LABEL: Record<string, string> = {
  CPM: '노출 과금(CPM)', CPC: '클릭 과금(CPC)', CPV: '조회 과금(CPV)', CPA: '전환 과금(CPA)', CPT: '기간 과금(CPT)', ROAS: '자동 입찰'
}
/** 세부 목적: 상품명 키워드 → 카탈로그 값 (없으면 undefined) */
function objectivesOf(product: string, guaranteed: boolean): string[] | undefined {
  const rules: [RegExp, string][] = [
    [/앱 설치/, '앱 설치'], [/카탈로그|판매/, '카탈로그 판매'], [/쇼핑 프로모션/, '쇼핑 프로모션'],
    [/웹사이트 전환/, '웹 전환'], [/전환/, '전환'], [/랜딩 페이지/, '랜딩페이지 조회'], [/링크 클릭/, '링크 클릭'],
    [/ThruPlay/, '동영상 조회(ThruPlay)'], [/6초 조회/, '동영상 조회(6초)'], [/조회/, '동영상 조회'],
    [/게시물 참여/, '게시물 참여'], [/팔로워/, '팔로워'], [/참여 유도/, '참여 유도'], [/인지도 및 트래픽/, '인지도·트래픽'],
    [/방문/, '방문'], [/도달|리치/, '도달'], [/인지도/, '브랜드 인지도']
  ]
  const hit = rules.find(([re]) => re.test(product))
  if (hit) return [hit[1]]
  return guaranteed ? [/CPT/.test(product) ? '기간 노출' : '노출'] : undefined
}
/** 지면: 매체·상품명 → 카탈로그 값 (없으면 undefined) */
function placementsOf(media: string, product: string): string[] | undefined {
  switch (media) {
    case 'kakao 모먼트':
      if (/채팅탭/.test(product)) return ['카카오톡 비즈보드(채팅탭)']
      if (/비즈보드/.test(product)) return ['카카오톡 비즈보드']
      if (/카탈로그/.test(product)) return ['카카오 상품 카탈로그']
      if (/포커스/.test(product)) return ['카카오 포커스 풀뷰']
      if (/프로필/.test(product)) return ['카카오 프로필 풀뷰']
      if (/동영상/.test(product)) return ['카카오 동영상']
      return ['카카오 디스플레이']
    case 'NAVER 성과형 DA':
      if (/스마트채널/.test(product)) return ['네이버 패밀리 매체 스마트채널']
      if (/밴드/.test(product)) return ['밴드']
      if (/쇼핑/.test(product)) return ['네이버 쇼핑']
      if (/메인/.test(product)) return ['네이버 메인']
      return ['네이버 피드']
    case 'NAVER 보장형 DA':
      if (/브랜드검색/.test(product)) return ['네이버 브랜드검색']
      if (/웹툰/.test(product)) return ['네이버 웹툰']
      if (/스노우/.test(product)) return ['스노우']
      if (/스마트채널/.test(product)) return ['네이버 스마트채널']
      return ['네이버 메인']
    case 'Google Ads':
      if (/마스트헤드/.test(product)) return ['유튜브 홈(마스트헤드)']
      if (/인스트림|범퍼|동영상|트루뷰/.test(product)) return ['유튜브']
      if (/디스플레이/.test(product)) return ['구글 디스플레이 네트워크']
      if (/앱 설치/.test(product)) return ['구글 플레이', '유튜브']
      return undefined
    case 'Meta': {
      const out = [/facebook/.test(product) && '페이스북', /instagram/.test(product) && '인스타그램'].filter(Boolean) as string[]
      return out.length ? out : undefined
    }
    case 'TikTok': return /Pangle/.test(product) ? ['틱톡', '팡글'] : ['틱톡']
    case 'SMR': return ['SMR']
    case 'Targetpick': return ['타겟픽']
    default: return undefined
  }
}
function attributesOf(media: string, product: string, idx: number): ACProductAttributes {
  const isGuaranteed = media === 'NAVER 보장형 DA' || /_CPT$|CPT$/.test(product)
  const code = (product.match(/_(CPC|CPM|CPV|CPA|CPT|ROAS)$/) || product.match(/(CPT)$/) || [])[1]
    ?? (media === 'Meta' || media === 'TikTok' ? 'CPM' : media === 'SMR' || media === 'Targetpick' ? 'CPM' : undefined)
  const isVideo = /동영상|비디오|인스트림|영상|Video|ThruPlay|범퍼|Live|콘텐츠|랜덤|트루뷰/.test(product) || media === 'SMR'
  const isCatalog = /카탈로그/.test(product)
  const formats = isCatalog ? ['카탈로그'] : /캐러셀/.test(product) ? ['캐러셀']
    : isVideo ? ['동영상'] : /배너|이미지|디스플레이|스플래시|보드|브랜드검색|풀뷰/.test(product) ? ['이미지'] : ['이미지', '동영상']
  const videoFormat = !formats.includes('동영상') ? undefined
    : /건너뛸 수 없는|논스킵/.test(product) ? '스킵 불가'
      : /범퍼|6초/.test(product) ? '범퍼(6초)'
        : media === 'TikTok' ? '숏폼 세로형'
          : '스킵 가능'
  const recommendedByMedia: Record<string, string> = {
    Meta: '20~30대 · 쇼핑 관심',
    TikTok: '10~20대 · 숏폼 시청',
    'kakao 모먼트': '20~40대 · 카카오톡 이용',
    'NAVER 성과형 DA': '30~40대 · 검색 이용',
    'Google Ads': '20~40대 · 영상 시청'
  }
  const devices = media === 'kakao 모먼트' || media === 'TikTok' || media === 'Targetpick' ? ['모바일']
    : media === 'NAVER 보장형 DA' ? (product.startsWith('P_') ? ['PC'] : product.startsWith('PM_') ? ['모바일', 'PC'] : ['모바일'])
      : ['모바일', 'PC']
  const minBudgets = [300, undefined, 500, 1000]
  return {
    objectives: objectivesOf(product, isGuaranteed),
    buyType: isGuaranteed ? '보장형' : '성과형',
    guarantee: isGuaranteed ? (/CPT/.test(product) ? '기간 보장(CPT)' : '노출 보장(CPM)') : undefined,
    billing: code ? BILLING_LABEL[code] : undefined,
    placements: placementsOf(media, product),
    formats,
    videoFormat,
    devices,
    minBudgetManwon: isGuaranteed ? 3000 : minBudgets[idx % 4],
    recommendedTarget: idx % 3 === 0 ? recommendedByMedia[media] : undefined
  }
}

/** 조건 id → 상품 속성 키 (✓·조건 완화 표시용) */
const CONDITION_ATTR: Record<string, ACAttributeKey> = {
  objective: 'objectives', buy: 'buyType', guarantee: 'guarantee', billing: 'billing', placement: 'placements',
  format: 'formats', video: 'videoFormat', device: 'devices', budget: 'minBudgetManwon'
}

function conditionMatches(cond: ACAppliedCondition, a: ACProductAttributes): boolean {
  switch (cond.conditionId) {
    case 'format': return !!a.formats?.some(f => cond.values.includes(f))
    case 'buy': return !!a.buyType && cond.values.includes(a.buyType)
    // 조건 값은 코드(CPC) 또는 카탈로그 값(클릭 과금(CPC)) 둘 다 허용
    case 'billing': return !!a.billing && cond.values.some(v => a.billing!.includes(v))
    case 'device': return !!a.devices?.some(d => cond.values.includes(d))
    case 'objective': return !!a.objectives?.some(o => cond.values.includes(o))
    case 'placement': return !!a.placements?.some(pl => cond.values.includes(pl))
    case 'video': return !!a.videoFormat && cond.values.includes(a.videoFormat)
    case 'guarantee': return !!a.guarantee && cond.values.some(v => a.guarantee!.startsWith(v))
    case 'budget': return a.minBudgetManwon !== undefined && a.minBudgetManwon <= Number(cond.values[0])
    default: return false
  }
}

function matchKeys(conditions: ACAppliedCondition[], a: ACProductAttributes) {
  const matched: ACAttributeKey[] = []
  const relaxed: ACAttributeKey[] = []
  for (const c of conditions) {
    const key = CONDITION_ATTR[c.conditionId]
    if (!key || c.exclude || a[key] === undefined) continue
    const ok = conditionMatches(c, a)
    if (c.relaxed) { if (!ok) relaxed.push(key) } else if (ok) matched.push(key)
  }
  return { matched, relaxed }
}

// ---------- 프로모션 (캠페인 기간 기준 예시) ----------

function promotionsOf(idx: number, start: string): ACPromotion[] {
  const base = (
    name: string, s: number, e: number, benefits: string[],
    more?: { quarter?: boolean; conditions?: string[]; notes?: string[] }
  ): ACPromotion => {
    // quarter: 원문이 분기 표기인 예시 (캠페인 시작일이 속한 분기, 날짜는 분기 첫날~마지막 날)
    const y = Number(start.slice(0, 4))
    const q = Math.floor((Number(start.slice(5, 7)) - 1) / 3)
    const qStart = `${y}-${String(q * 3 + 1).padStart(2, '0')}-01`
    const qEnd = addDays(`${q === 3 ? y + 1 : y}-${String(q === 3 ? 1 : q * 3 + 4).padStart(2, '0')}-01`, -1)
    const startDate = more?.quarter ? qStart : addDays(start, s)
    const endDate = more?.quarter ? qEnd : addDays(start, e)
    return {
      name,
      periodText: more?.quarter ? `${String(y).slice(2)}년 ${q + 1}Q` : `${startDate.replace(/-/g, '.')} ~ ${endDate.replace(/-/g, '.')}`,
      startDate,
      endDate,
      benefits,
      conditions: more?.conditions ?? ['1,000만원 이상 집행 시'],
      notes: more?.notes ?? ['다른 프로모션과 중복 적용 불가'],
      sourceUrl: 'https://mts.example.com/promotion'
    }
  }
  switch (idx) {
    // 분기 표기 + 대상별 조건 2개 + 유의사항 5개: 유의사항 3개까지 보이고 `+2개 더 보기` (6.10.3)
    case 0: return [base('분기 비즈보드 보너스', 0, 0, ['보너스율 50%'], {
      quarter: true,
      conditions: ['카카오 모먼트 집행 광고주: 3,000만원 이상 집행 시', '카카오 모먼트 최초 집행 광고주: 500만원 이상 집행 시'],
      notes: [
        '광고주 단위로 부여',
        '총 합산 보너스율은 최대 50%에 한함',
        '입점사 할인(10%)은 단가에 선적용 후 보너스 적용',
        '구좌제 상품은 보너스 밸류로 제공',
        '청구 월 단위로 적용되며 이월 소진 불가'
      ]
    })]
    // 겹치는 프로모션 2개: 겹친 날이 더 많은 '런칭 지원'이 표시돼야 함 (6.5)
    case 3: return [
      base('신규 광고주 웰컴 혜택', 0, 9, ['첫 집행 5% 할인']),
      base('시즌 런칭 패키지', 5, 24, ['소재 교체 1회 무상'], {
        conditions: ['광고기간 2주 (최소 집행 단위)'],
        notes: [
          '수수료율: 광고비의 15% (대행사 또는 렙사 단독 진행 시) / 20% (대행사+렙사 공동 진행 시)',
          '위약금: 라이브 3주 전 취소 시 30%, 2주 전 취소 시 50%',
          '데이터 리포트는 주간 리포트로 제공되며, 매주 월요일 오전 10시 이전에 전달',
          '제공 구좌는 배너 별로 1개 구좌이며, 단독 노출이 아닌 타 배너와 함께 노출'
        ]
      })
    ]
    case 6: return [base('쇼핑 영역 시즌 할인', 3, 30, ['CPC 8% 할인'])]
    // 캠페인 기간과 겹치지 않음: 표시되면 안 됨 (V10)
    case 9: return [base('지난 분기 영상 프로모션', -40, -1, ['조회당 단가 6% 할인'])]
    case 26: return [base('디스플레이 네트워크 보너스', 0, 14, ['노출 5% 추가'])]
    default: return []
  }
}

// ---------- 점수 ----------

/** Best Match가 점수 합 1위가 아닌 예시(변형 A·D): 0번은 가중치 높은 축이 강하고, 1번은 낮은 축이 강해 합은 더 큼 */
const HANDCRAFTED: Record<number, number[]> = {
  0: [96, 95, 90, 70, 60, 62],
  1: [80, 74, 80, 96, 99, 98]
}

function scoresOf(spec: VariantSpec, variant: Variant, idx: number, group: ACFitGroup, order: number, rnd: () => number) {
  const scores: Record<string, number> = {}
  const useHand = (variant === 'A' || variant === 'D') && HANDCRAFTED[idx]
  // 상품마다 강한 축·약한 축이 뚜렷하도록 축별 편차를 크게 둠 (칸 높이가 축마다 달라 보이게)
  const base = group === 'best' ? 70 - order * 0.9 : 52 - order * 0.5
  const spread = group === 'best' ? 36 : 36
  spec.axisIds.forEach((axisId, k) => {
    if (useHand) { scores[axisId] = HANDCRAFTED[idx][k]; return }
    scores[axisId] = clamp(base + (rnd() - 0.5) * 2 * spread)
  })
  // B·C: 0번을 확실한 1위로 (그린이 맨 왼쪽인 예시). 축별 차이는 남김
  if ((variant === 'B' || variant === 'C') && idx === 0) {
    const profile = [97, 88, 94, 79, 91, 84]
    spec.axisIds.forEach((id, k) => { scores[id] = profile[k] })
  }
  // Good Fit: 약점 축 1개를 뚜렷하게
  if (group === 'good') {
    const weak = spec.axisIds[Math.floor(rnd() * spec.axisIds.length)]
    scores[weak] = clamp(scores[weak] - 22)
  }
  return scores
}

const sumOf = (scores: Record<string, number>) => Object.values(scores).reduce((a, b) => a + b, 0)
/** 축 점수를 비율대로 맞춰 점수 합을 목표값에 가깝게 함 (축별 강약은 유지) */
function scaleTo(scores: Record<string, number>, target: number) {
  // 상한(99)에 걸린 축 때문에 합이 모자라면 몇 번 더 맞춤
  for (let n = 0; n < 4; n++) {
    const f = target / (sumOf(scores) || 1)
    Object.keys(scores).forEach(id => { scores[id] = clamp(scores[id] * f) })
  }
}
/** Best Fit i번째(0 = Best Match)의 목표 비율 */
function shapeRatio(spec: VariantSpec, i: number): number {
  const { head, tailFrom, tailTo } = spec.shape
  if (i < head.length) return head[i]
  const tailLen = spec.bestCount - head.length
  const t = tailLen <= 1 ? 0 : (i - head.length) / (tailLen - 1)
  return tailFrom + (tailTo - tailFrom) * t
}

// ---------- 결과 생성 ----------

/** Good Fit 선별 이유 ① (상품별): 이 캠페인에 함께 볼 이유 (인덱스 24~49) */
const GOOD_LEADS: string[] = [
  '{시기} 런칭 소식을 동호회·모임 이용자에게 알리기 좋은 밴드 피드 상품이에요.',
  '{목적} 목적의 이번 캠페인에서 네이버 패밀리 서비스 이용자까지 넓혀 주는 배너 상품이에요.',
  '{업종} 브랜드를 제휴 사이트 곳곳에서 꾸준히 보여 주기 좋은 배너 상품이에요.',
  '{시기} 런칭 당일 하루를 크게 알려야 할 때 함께 쓰기 좋은 유튜브 홈 대형 영상 상품이에요.',
  '{시기} 런칭 노출량을 미리 확보해 두고 싶을 때 맞는 인스타그램 예약형 상품이에요.',
  '{업종} 신제품에 대한 좋아요·댓글 반응을 모으고 싶을 때 맞는 페이스북 피드 상품이에요.',
  '{업종} 제품 여러 개를 한 번에 넘겨 보여 주기 좋은 틱톡 이미지 슬라이드 상품이에요.',
  '{시기} 런칭 이후에도 브랜드 계정 팔로워를 꾸준히 늘리고 싶을 때 맞는 틱톡 영상 상품이에요.',
  '{시기} 런칭 기간 동안 카카오 상단 큰 보드 자리를 잡아 두기 좋은 기간형 상품이에요.',
  '카카오톡 친구 프로필을 여는 순간 화면 전체로 {업종} 브랜드를 보여 주는 기간형 상품이에요.',
  '{시기} 런칭 시간대에 맞춰 네이버 PC 첫 화면을 잡아 두기 좋은 시간대형 상품이에요.',
  '웹툰을 즐겨 보는 젊은 독자에게 {업종} 브랜드를 알리기 좋은 웹툰 배너 상품이에요.',
  '방송 클립을 보는 다양한 시청자에게 {시기} 런칭 영상을 넓게 보여 주기 좋은 상품이에요.',
  '생방송을 보는 시청자에게 {시기} 런칭 영상을 실시간으로 보여 주기 좋은 상품이에요.',
  '제휴 앱을 여는 순간 화면 전체로 {업종} 브랜드의 첫인상을 남기기 좋은 상품이에요.',
  '제휴 앱 화면 아래쪽에서 {업종} 브랜드를 꾸준히 보여 주기 좋은 띠배너 상품이에요.',
  '{업종} 브랜드 앱 설치를 함께 늘리고 싶을 때 맞는 구글 앱 설치 상품이에요.',
  '인스타그램 이용자의 {업종} 브랜드 앱 설치를 늘리고 싶을 때 맞는 상품이에요.',
  '{시기} 이벤트 참여를 네이버 피드에서 모으고 싶을 때 맞는 참여형 상품이에요.',
  '{시기} 런칭 영상을 유튜브에서 많은 사람에게 한 번씩 보여 주기 좋은 상품이에요.',
  '{업종} 신제품 영상을 짧게라도 끝까지 보게 하고 싶을 때 맞는 틱톡 영상 상품이에요.',
  '스노우 앱을 여는 순간 화면 전체로 {업종} 브랜드를 보여 주기 좋은 상품이에요.',
  '{목적} 목적의 이번 캠페인에서 카카오 서비스 방문을 함께 늘려 주는 배너 상품이에요.',
  '{시기} 런칭 기간에 하루 동안 닿는 사람 수를 늘리고 싶을 때 맞는 페이스북 상품이에요.',
  '{업종} 브랜드 영상을 네이버 피드에서 보여 주고 시청을 모으기 좋은 상품이에요.',
  '유튜브 검색 결과와 관련 영상 목록에서 {업종} 영상을 찾아보게 하는 상품이에요.'
]
/** Good Fit 선별 이유용 근거 라벨 문구 (샘플): 축 id → 그 축을 받치는 근거 라벨 값 */
const GOOD_STRONG_EVIDENCE: Record<string, string> = {
  fit: '같은 업종 집행 경험이 많아', kpi: '효율 등급이 높은 가성비형이라', exp: '같은 업종 집행 경험이 많아',
  trend: '매일 여는 일상 앱이라', reach: '규모 등급이 대형이라', target: '코어 유저가 있어'
}
/** Good Fit 약한 축의 근거 라벨 값 (부정적 값은 Good Fit 약한 축에만) */
const GOOD_WEAK_EVIDENCE: Record<string, string> = {
  fit: '단가·효율 유형이 주의형이라', kpi: '단가가 상승 추세라', exp: '같은 업종 집행 경험이 적어',
  trend: '간헐적으로 여는 앱이라', reach: '버티컬 매체라', target: '규모 등급이 중형이라'
}
function fillText(t: string, ctx: Record<string, string>): string {
  return t.replace(/\{(업종|목적|시기)\}/g, (_, k) => ctx[k])
}

/** 차트 해석 길이 (공백 포함, 15.1 Q24) */
export const AC_INSIGHT_LEN = { min: 150, max: 170 }
/**
 * SpinX 차트 해석 샘플 (화면정의서 5.4.1). 실제로는 SpinX가 유형을 분류해 작성함.
 * 구성: 모양 → 이유(막대를 높게 만든 평가 축) → 행동. 인접형은 한 구로 덧붙임. 차트 밖 내용(캠페인 설명·완화)은 쓰지 않음. 150~170자에 맞춤
 */
function insightOf(p: ACFitProfile, ctx: Record<string, string>): string {
  const k = p.cliffAt ?? 3
  const shapeText: Record<ACFitProfile['shape'], string> = {
    dominant: '1위가 다른 매체·상품보다 확연히 앞서 있습니다.',
    cliff: `상위 ${k}개의 적합도가 비슷하게 높고, 그 아래부터는 뚜렷하게 낮아집니다.`,
    even: 'Best Fit 안에서는 매체·상품 간 적합도 차이가 크지 않습니다.',
    gradual: '순위가 내려갈수록 적합도가 고르게 조금씩 낮아집니다.'
  }
  const shape = shapeText[p.shape]
  // 이유: 막대를 높게 만든 평가 축만 (캠페인 설명과의 연결·완화는 상단 브리핑 몫)
  const reason = p.shape === 'even'
    ? `대부분의 막대가 ${ctx.강점축}에서 고르게 높은 평가를 받아 높이가 비슷합니다.`
    : `1위 막대는 ${ctx.강점축}에서 가장 높은 평가를 받은 영향이 큽니다.`
  const detailText: Record<ACFitProfile['shape'], string> = {
    dominant: '다음 순위와는 대부분의 평가 축에서 고르게 차이가 납니다.',
    cliff: `${k + 1}위부터는 주요 평가 축 점수가 함께 낮아집니다.`,
    even: '어느 쪽을 골라도 적합도 손해는 크지 않습니다.',
    gradual: '끊기는 지점이 없어 담을 개수는 자유롭게 정해도 됩니다.'
  }
  const actionText: Record<ACFitProfile['shape'], string> = {
    dominant: '순위대로 1위부터 담아 보시길 권합니다.',
    cliff: `상위 ${k}개를 먼저 담고, 나머지는 필요할 때 더해 보세요.`,
    even: 'All-Rounder나 Industry Favorite처럼 다른 기준으로 골라도 좋습니다.',
    gradual: '막대에 마우스를 올려 평가 축별 강점을 비교하며 골라 보세요.'
  }
  const action = actionText[p.shape]
  const extras = p.boundary === 'adjacent' ? ['Good Fit 상위도 차이가 작아 함께 볼 만합니다.'] : []
  // 길이 보정용 문장 (차트 안의 사실만): 모양 설명 보충, 막대 hover 안내
  const pads = [detailText[p.shape], '막대에 마우스를 올리면 평가 축별 비중을 볼 수 있습니다.', '막대 높이는 평가 축 점수의 합입니다.']
  const combos = [[], [0], [1], [2], [0, 2], [0, 1], [1, 2], [0, 1, 2]]
  const build = (padIdx: number[], ex: string[]) =>
    [shape, reason, ...padIdx.map(i => pads[i]), action, ...ex].join(' ')
  for (let exN = extras.length; exN >= 0; exN--) {
    for (const c of combos) {
      const t = build(c, extras.slice(0, exN))
      if (t.length >= AC_INSIGHT_LEN.min && t.length <= AC_INSIGHT_LEN.max) return t
    }
  }
  return build([0], extras)
}

/** 결과 매체·상품 합계 상한 (Best Fit + Good Fit) */
const AC_RESULT_MAX = 30
/** Focus Picks SpinX 해석 샘플: 카드마다 왜 선정됐는지 한 문장. 실제로는 SpinX가 평가 축·근거 라벨로 작성 */
function altInsightOf(cards: ACAltCard[], items: ACResultItem[], axes: ACEvalAxis[]): string {
  const best = items.filter(i => i.group === 'best')
  const name = (id: string) => axes.find(a => a.id === id)?.name ?? id
  return cards.map(c => {
    const it = items.find(i => i.id === c.itemId)!
    const ranked = axes.map(a => ({ id: a.id, p: topPercent(it, a.id, best) })).sort((x, y) => x.p - y.p)
    const strong = name(ranked[0].id)
    const weak = ranked[ranked.length - 1]
    if (c.kind === 'allRounder') return `All-Rounder는 가장 약한 ${name(weak.id)}에서도 Best Fit 상위 ${weak.p}% 안에 들어, 어느 평가 축에서도 크게 뒤처지지 않습니다.`
    if (c.kind === 'industryFavorite') return c.stage === 1
      ? `Industry Favorite은 같은 업종 집행 경험이 Best Fit 중 가장 많고, ${strong} 평가도 높습니다.`
      : 'Industry Favorite은 같은 업종 집행 기록이 있는 매체·상품이 없어, 남은 것 중 적합도가 가장 높은 것을 골랐습니다.'
    return c.stage === 1
      ? `New Try는 같은 업종에서 덜 쓰였지만 ${strong} 평가가 높아 새롭게 시도해 볼 만합니다.`
      : c.stage === 2
        ? `New Try는 같은 업종 집행 기록을 확인할 수 없지만 ${strong} 평가가 높습니다.`
        : 'New Try는 업종 집행 기준으로 고를 후보가 없어, 남은 것 중 적합도가 가장 높은 것을 골랐습니다.'
  }).join(' ')
}
function buildResult(curation: ACCuration, variant: Variant): ACCurationResult {
  const spec = VARIANTS[variant]
  const rnd = mulberry32(curation.id * 7919 + variant.charCodeAt(0))
  const kpi = evalKpiOf(curation.purposes)
  const axes = axesOf(spec.axisIds, kpi.label)
  const ctx = {
    업종: curation.industry,
    목적: kpi.label,
    시기: `${Number(curation.startDate.slice(5, 7))}월`
  }

  const make = (idx: number, group: ACFitGroup, order: number): ACResultItem => {
    const [mediaName, productName, description] = PRODUCTS[idx]
    const attributes = attributesOf(mediaName, productName, idx)
    const { matched, relaxed } = matchKeys(spec.conditions, attributes)
    const axisScores = scoresOf(spec, variant, idx, group, order, rnd)
    let headline: string
    let reason: string
    if (group === 'best') {
      headline = fillText(BEST_TEXTS[idx][0], ctx)
      reason = fillText(BEST_TEXTS[idx][1], ctx)
    } else {
      // Good Fit 선별 이유 (6.3.2): ① 함께 볼 이유 → ② 상대적으로 약한 축 + 근거 라벨(부정적 값은 여기서만). 그룹 표현 없음
      const sorted = spec.axisIds.slice().sort((a, b) => axisScores[b] - axisScores[a])
      const strongId = sorted[0]
      const weakId = sorted[sorted.length - 1]
      const strong = axes.find(a => a.id === strongId)!.name
      const weak = axes.find(a => a.id === weakId)!.name
      headline = `${strong} 평가는 괜찮은 편이에요`
      const se = GOOD_STRONG_EVIDENCE[strongId]
      const we = GOOD_WEAK_EVIDENCE[weakId]
      // ②는 문장 틀을 돌려 가며 써서 목록에서 같은 문장이 반복되지 않게 함
      const tails = [
        `${se} ${strong} 평가는 높은 편이지만, ${we} ${weak} 평가는 낮아 보완용으로 맞아요.`,
        `${strong} 평가는 높지만 ${we} ${weak} 평가가 낮은 편이라, 주력보다는 보조로 함께 쓰기 좋아요.`,
        `${se} ${strong} 평가가 높아요. 다만 ${we} ${weak} 평가는 낮아, 다른 상품과 묶어 쓰면 좋아요.`
      ]
      // 100~120자에 맞춤: 순서대로 돌려 쓰되 범위를 벗어나면 다른 틀 → 보강 구를 붙인 틀 순으로 고름
      const lead = fillText(GOOD_LEADS[idx - 24], ctx)
      const pad = ' 예산을 나눠 함께 담기 좋아요.'
      const rotated = tails.map((_, k) => tails[(order + k) % tails.length])
      const candidates = [...rotated, ...rotated.map(t => t + pad)].map(t => `${lead} ${t}`)
      reason = candidates.find(t => t.length >= 100 && t.length <= 120)
        ?? candidates.reduce((a, b) => (Math.abs(b.length - 110) < Math.abs(a.length - 110) ? b : a))
    }
    return {
      id: `p${idx}`,
      group,
      rank: 0,
      mediaName,
      productName,
      description,
      unit: 'product',
      detail: DETAILS[idx],
      headline,
      reason,
      axisScores,
      attributes,
      matchedAttributeKeys: matched,
      relaxedAttributeKeys: relaxed,
      promotions: promotionsOf(idx, curation.startDate),
      boSupported: (boMediaData as Record<string, string[]>)[mediaName]?.includes(productName) ?? false,
      industryRuns: null
    }
  }

  const best = Array.from({ length: spec.bestCount }, (_, i) => make(i, 'best', i))
  // 결과는 Best Fit + Good Fit 합계 최대 30개 (화면정의서 6.1)
  const good = Array.from({ length: Math.min(spec.goodCount, AC_RESULT_MAX - spec.bestCount) }, (_, j) => make(24 + j, 'good', j))
  // 샘플 전제: 축 점수에 가중치가 포함되어 점수 합 = 종합 적합도. 변형별 모양에 맞춰 점수 합을 맞춤
  const top = spec.axisIds.length * 80
  best.forEach((it, i) => scaleTo(it.axisScores, top * shapeRatio(spec, i)))
  good.forEach((it, j) => scaleTo(it.axisScores, top * (spec.goodFrom - j * 0.012)))
  for (const group of [best, good]) {
    group.slice().sort((a, b) => sumOf(b.axisScores) - sumOf(a.axisScores)).forEach((it, r) => { it.rank = r + 1 })
  }
  // 업종 집행 건수 (샘플): Best Match는 변형별 값, 나머지는 결정적 난수. 일부는 0건·모름
  best.forEach((it, i) => {
    if (spec.runs.unknown.includes(i)) { it.industryRuns = null; return }
    if (i === 0) { it.industryRuns = spec.runs.bestMatch; return }
    const r = rnd()
    it.industryRuns = r < 0.18 ? 0 : Math.round(4 + r * 120)
  })
  good.forEach(it => { it.industryRuns = rnd() < 0.2 ? null : Math.round(rnd() * 60) })
  const items: ACResultItem[] = [...best, ...good]
  items.filter(i => i.group === 'best').forEach(i => {
    if (BO_UNSUPPORTED_RANKS.includes(i.rank)) i.boUnsupported = true
    const kpis = Object.entries(BO_NO_MODEL_RANKS).filter(([, ranks]) => ranks.includes(i.rank)).map(([k]) => k)
    if (kpis.length) i.boNoModelKpis = kpis
  })
  const bestMatch = items.find(i => i.group === 'best' && i.rank === 1)!

  const altCards = selectAltCards(items)
  const altInsight = !spec.insightOk ? null : altInsightOf(altCards, items, axes)
  const profile = classifyFit(items)
  const strongAxis = axes.slice().sort((a, b) => bestMatch.axisScores[b.id] - bestMatch.axisScores[a.id])[0].name
  const insight = !spec.insightOk ? null : insightOf(profile, { ...ctx, 강점축: strongAxis })
  return {
    curation,
    axes,
    axesFromDescription: spec.fromDescription,
    evalKpi: kpi,
    totalPool: spec.totalPool,
    items,
    bestMatchId: bestMatch.id,
    altCards,
    appliedConditions: spec.conditions,
    appliedTraits: spec.traits,
    insight,
    altInsight,
    generatedAt: (curation.completedAt ?? curation.created).slice(0, 10),
    // 샘플: 매월 1일 업데이트되는 매체·상품 리스트로 생성했다고 가정
    poolUpdatedAt: `${(curation.completedAt ?? curation.created).slice(0, 7)}-01 09:00`,
  }
}

// ---------- 공개 API ----------

const cache = new Map<number, ACCurationResult>()

/** 결과 조회. Completed가 아니거나 없는 id면 null */
export function getACResult(id: number): ACCurationResult | null {
  const curation = sampleACCurations.find(c => c.id === id)
  if (!curation || curation.status !== 'Completed') return null
  if (!cache.has(id)) cache.set(id, buildResult(curation, VARIANT_BY_CURATION[id] ?? 'A'))
  return cache.get(id)!
}
