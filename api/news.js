const OPENAI_MODEL = 'gpt-4.1-mini';
const GEMINI_MODEL = 'gemini-2.5-flash';

const CATEGORIES = {
  philosophy: { name: '철학', sources: 'Daily Nous, Stanford Encyclopedia of Philosophy' },
  theology: { name: '신학', sources: 'Harvard Divinity School, Westminster Theological Journal, Calvin Theological Journal, PRTS, TGC' },
  science: { name: '자연과학', sources: 'Nature, Science, Scientific American' },
  physics: { name: '물리학', sources: 'Quanta Magazine, Physics Today, Phys.org' },
  space: { name: '천체/우주', sources: 'Space.com, Sky & Telescope' },
  it: { name: '아이티/IT', sources: 'MIT Technology Review, Wired, The Verge' },
  psychology: { name: '심리학', sources: 'Psychology Today, APA PsycPORT' },
  medicine: { name: '의학', sources: 'NEJM, The Lancet, Medscape' },
  health: { name: '헬스/운동', sources: 'Healthline, Sports Nutrition' },
  fashion: { name: '패션', sources: 'Business of Fashion, Vogue Business' },
};

function buildInstruction(category) {
  return `당신은 세계 최고의 학술 뉴스 번역가이자 큐레이터입니다.
최근 1주일간 ${category.name} 분야의 권위 있는 매체(${category.sources})에서 발표된 핵심 기사 3개를 찾아주세요.
신학 분야는 자유주의/비평학적 관점과 개혁주의/정통주의 관점을 균형 있게 포함하세요.
실제 원문 링크가 확인되는 기사만 포함하세요.
결과는 반드시 JSON만 반환하세요.
형식:
{
  "articles": [
    {
      "title": "번역된 한글 제목",
      "originalTitle": "Original English Title",
      "source": "출처 매체 이름",
      "summary": "기사 핵심 내용을 한국어 3문장으로 요약",
      "url": "기사 원문 링크"
    }
  ]
}`;
}

function getOpenAIText(result) {
  if (result.output_text) {
    return result.output_text;
  }

  return (
    result.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text)
      .filter(Boolean)
      .join('\n') ?? ''
  );
}

function getGeminiText(result) {
  return result.candidates?.[0]?.content?.parts?.map((part) => part.text).filter(Boolean).join('\n') ?? '';
}

async function callOpenAI(category) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || OPENAI_MODEL,
      input: buildInstruction(category),
      tools: [{ type: 'web_search' }],
      text: {
        format: {
          type: 'json_schema',
          name: 'academic_news',
          strict: true,
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              articles: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    title: { type: 'string' },
                    originalTitle: { type: 'string' },
                    source: { type: 'string' },
                    summary: { type: 'string' },
                    url: { type: 'string' },
                  },
                  required: ['title', 'originalTitle', 'source', 'summary', 'url'],
                },
              },
            },
            required: ['articles'],
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${detail.slice(0, 220)}`);
  }

  const result = await response.json();
  return JSON.parse(getOpenAIText(result));
}

async function callGemini(category) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildInstruction(category) }] }],
        tools: [{ google_search: {} }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${detail.slice(0, 220)}`);
  }

  const result = await response.json();
  return JSON.parse(getGeminiText(result));
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { categoryId } = request.body ?? {};
    const category = CATEGORIES[categoryId];

    if (!category) {
      return response.status(400).json({ error: 'Unknown category' });
    }

    if (!process.env.OPENAI_API_KEY && !process.env.GEMINI_API_KEY) {
      return response.status(500).json({
        error: 'Missing API key',
        detail: 'Set OPENAI_API_KEY or GEMINI_API_KEY in Vercel Environment Variables, then redeploy.',
      });
    }

    const data = process.env.OPENAI_API_KEY ? await callOpenAI(category) : await callGemini(category);
    return response.status(200).json({
      provider: process.env.OPENAI_API_KEY ? 'OpenAI' : 'Gemini',
      articles: Array.isArray(data.articles) ? data.articles.slice(0, 3) : [],
    });
  } catch (error) {
    return response.status(500).json({
      error: 'Failed to fetch academic news',
      detail: error.message,
    });
  }
}
