// 서버(Claude API)에 키워드 그룹핑을 요청한다 — 사용자가 명시적으로 버튼을 눌렀을 때만 호출됨.
export async function groupKeywords(keywords) {
  const res = await fetch('/api/group-keywords', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keywords }),
  })
  if (!res.ok) {
    throw new Error('키워드 그룹핑 요청이 실패했습니다.')
  }
  return res.json()
}
