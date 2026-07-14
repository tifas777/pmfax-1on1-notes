// 서버(Claude API 연동)에 요약을 요청한다. 서버가 없거나 실패하면 에러를 던진다.
export async function summarize({ memo, hasRecording }) {
  const res = await fetch('/api/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memo, hasRecording }),
  })
  if (!res.ok) {
    throw new Error('요약 요청이 실패했습니다.')
  }
  return res.json()
}
