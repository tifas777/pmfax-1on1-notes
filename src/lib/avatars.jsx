// 추상화된 2D 스타일 프로필 아바타 5종 (팀원 생성 시 랜덤 배정)
// 네이비/블루 톤으로 통일 — 그라데이션 없이 단색으로 톤 다운
const PALETTE = ['#1F3864', '#2E75B6', '#4A6FA5', '#6D89A8', '#A9BFD1']

export function Avatar({ seed = 1, size = 56 }) {
  const fill = PALETTE[(seed - 1) % PALETTE.length]
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="프로필 아바타">
      <circle cx="32" cy="32" r="32" fill={fill} />
      <circle cx="32" cy="26" r="12" fill="#ffffff" opacity="0.9" />
      <path d="M12 58c2-12 12-18 20-18s18 6 20 18" fill="#ffffff" opacity="0.9" />
    </svg>
  )
}
