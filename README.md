# Academic Insight Hub

분야별 최신 학술, 과학, 기술, 의학 뉴스를 검색하고 한국어로 요약하는 React 앱입니다. 프론트엔드는 Vite로 구성되어 있고, 서버리스 API는 OpenAI 또는 Gemini 중 설정된 키를 사용합니다.

## 주요 기능

- 철학, 신학, 자연과학, 물리학, 우주, IT, 심리학, 의학, 헬스, 패션 카테고리 지원
- 최신 기사 3개 검색 및 한국어 제목/요약 제공
- OpenAI Responses API `web_search` 우선 사용
- `OPENAI_API_KEY`가 없으면 `GEMINI_API_KEY`로 대체
- API 키를 브라우저 코드에 노출하지 않는 서버리스 구조

## 로컬 실행

```bash
npm install
npm run dev
```

Vercel 서버리스 API까지 로컬에서 함께 테스트하려면:

```bash
npm install -g vercel
vercel dev
```

루트에 `.env` 파일을 만들고 아래 중 하나를 설정하세요.

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

또는:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

## GitHub 업로드

```bash
git init
git add .
git commit -m "Initial academic insight hub"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/academic-insight-hub.git
git push -u origin main
```

## Vercel 배포

1. GitHub에 저장소를 올립니다.
2. Vercel에서 `New Project`를 누르고 해당 저장소를 선택합니다.
3. Environment Variables에 `OPENAI_API_KEY` 또는 `GEMINI_API_KEY`를 등록합니다.
4. Deploy를 누릅니다.

Vercel은 Vite 프론트엔드와 `api/news.js` 서버리스 함수를 자동으로 인식합니다.

이미 배포한 뒤 환경변수를 추가했다면 `Deployments`에서 최신 배포를 `Redeploy`해야 새 키가 적용됩니다.

## 주의

`.env` 파일은 절대 GitHub에 올리지 마세요. 이 프로젝트의 `.gitignore`에 이미 제외되어 있습니다.
