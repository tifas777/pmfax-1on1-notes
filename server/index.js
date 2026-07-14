import 'dotenv/config'
import express from 'express'
import Anthropic from '@anthropic-ai/sdk'

const PORT = process.env.SERVER_PORT || 5175
const MODEL = 'claude-haiku-4-5' // 저비용/빈번 호출용 모델

const client = new Anthropic() // ANTHROPIC_API_KEY 환경변수에서 읽음

const app = express()
app.use(express.json())

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: '면담 내용 한글 요약, 2~4문장' },
    keywords: {
      type: 'array',
      items: { type: 'string' },
      description: '핵심 키워드. 내용이 있으면 3개, 내용이 없으면 빈 배열',
    },
  },
  required: ['summary', 'keywords'],
  additionalProperties: false,
}

app.post('/api/summarize', async (req, res) => {
  const { memo, hasRecording } = req.body

  if (!memo) {
    return res.json({
      summary: hasRecording
        ? '(요약 실패) 메모가 없어 요약할 내용이 없습니다. 녹음 기반 요약은 실제 STT 연동 후 지원됩니다.'
        : '(요약 실패) 입력된 내용이 없습니다.',
      keywords: [],
    })
  }

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 512,
      system:
        '너는 팀 리더의 1:1 면담 메모를 요약하는 도우미다. 한국어로 간결하게 요약하고, 핵심 키워드를 뽑아라.',
      messages: [{ role: 'user', content: `면담 메모:\n${memo}` }],
      output_config: { format: { type: 'json_schema', schema: SUMMARY_SCHEMA } },
    })

    const textBlock = response.content.find((b) => b.type === 'text')
    const parsed = JSON.parse(textBlock.text)
    res.json(parsed)
  } catch (err) {
    console.error('summarize error:', err)
    res.status(500).json({ error: '요약 생성에 실패했습니다.' })
  }
})

const GROUP_SCHEMA = {
  type: 'object',
  properties: {
    groups: {
      type: 'array',
      description: '공통 주제로 묶을 수 있는 키워드 그룹들. 억지로 묶을 필요는 없음',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: '그룹 이름 (짧은 한글, 예: 워크로드/번아웃)' },
          keywords: { type: 'array', items: { type: 'string' } },
        },
        required: ['label', 'keywords'],
        additionalProperties: false,
      },
    },
  },
  required: ['groups'],
  additionalProperties: false,
}

app.post('/api/group-keywords', async (req, res) => {
  const { keywords } = req.body

  if (!Array.isArray(keywords) || keywords.length < 2) {
    return res.json({ groups: [] })
  }

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: `너는 팀 리더를 돕는 HR/멘토링 전문가다. 주어진 1:1 면담 키워드 목록을 멘토링/HR 관점에서 공통 주제로 묶일 수 있는 것끼리만 그룹핑해라.
- 명확한 공통 주제가 없으면 절대 억지로 묶지 마라. 묶이지 않는 키워드는 결과에 포함하지 않아도 된다.
- 그룹은 반드시 2개 이상의 키워드를 포함해야 한다.
- 그룹 이름은 짧고 명확한 한글로 지어라.`,
      messages: [{ role: 'user', content: `키워드 목록: ${keywords.join(', ')}` }],
      output_config: { format: { type: 'json_schema', schema: GROUP_SCHEMA } },
    })

    const textBlock = response.content.find((b) => b.type === 'text')
    const parsed = JSON.parse(textBlock.text)

    // 안전장치: 모델이 원본에 없는 키워드를 만들어내거나 1개짜리 그룹을 반환할 경우 걸러냄
    const keywordSet = new Set(keywords)
    const groups = (parsed.groups || [])
      .map((g) => ({ label: g.label, keywords: (g.keywords || []).filter((k) => keywordSet.has(k)) }))
      .filter((g) => g.keywords.length >= 2)

    res.json({ groups })
  } catch (err) {
    console.error('group-keywords error:', err)
    res.status(500).json({ error: '키워드 그룹핑에 실패했습니다.' })
  }
})

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`)
})
