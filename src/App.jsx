import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Atom,
  BookOpen,
  Brain,
  ChevronRight,
  Cross,
  Cpu,
  Dumbbell,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Shirt,
  Star,
  Stethoscope,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'philosophy', name: '철학', icon: BookOpen, sources: 'Daily Nous, Stanford Encyclopedia of Philosophy' },
  { id: 'theology', name: '신학', icon: Cross, sources: 'Harvard Divinity School, Westminster Theological Journal, Calvin Theological Journal, PRTS, TGC' },
  { id: 'science', name: '자연과학', icon: Globe, sources: 'Nature, Science, Scientific American' },
  { id: 'physics', name: '물리학', icon: Atom, sources: 'Quanta Magazine, Physics Today, Phys.org' },
  { id: 'space', name: '천체/우주', icon: Star, sources: 'Space.com, Sky & Telescope' },
  { id: 'it', name: '아이티/IT', icon: Cpu, sources: 'MIT Technology Review, Wired, The Verge' },
  { id: 'psychology', name: '심리학', icon: Brain, sources: 'Psychology Today, APA PsycPORT' },
  { id: 'medicine', name: '의학', icon: Stethoscope, sources: 'NEJM, The Lancet, Medscape' },
  { id: 'health', name: '헬스/운동', icon: Dumbbell, sources: 'Healthline, Sports Nutrition' },
  { id: 'fashion', name: '패션', icon: Shirt, sources: 'Business of Fashion, Vogue Business' },
];

const sampleArticles = {
  philosophy: [
    {
      title: '철학 학술지와 공개 강연에서 다시 주목받는 자유의지 논쟁',
      originalTitle: 'Free Will Debates Return to Public Philosophy',
      source: 'Sample Insight',
      summary:
        '최근 철학계에서는 결정론, 책임, 의식의 관계를 다시 묻는 논의가 이어지고 있습니다. 대중 철학 매체들은 신경과학의 발견이 윤리적 책임 개념을 얼마나 바꿀 수 있는지 소개합니다. 이 주제는 법철학과 마음철학을 연결하는 핵심 쟁점으로 확장되고 있습니다.',
      url: 'https://plato.stanford.edu/',
    },
  ],
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, options, retries = 3, backoff = 900) {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
  } catch (error) {
    if (retries <= 0) {
      throw error;
    }
    await delay(backoff);
    return fetchWithRetry(url, options, retries - 1, backoff * 2);
  }
}

function App() {
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [articles, setArticles] = useState(sampleArticles);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [provider, setProvider] = useState('Sample');

  const ActiveIcon = activeCategory.icon;
  const currentArticles = articles[activeCategory.id] ?? [];

  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('ko-KR', {
        dateStyle: 'long',
        timeStyle: 'short',
      }).format(new Date()),
    [],
  );

  const getLatestNews = async (category) => {
    setLoading(true);
    setError('');

    try {
      const result = await fetchWithRetry('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: category.id }),
      });

      const nextArticles = Array.isArray(result.articles) ? result.articles.slice(0, 3) : [];

      if (nextArticles.length === 0) {
        throw new Error('No articles returned');
      }

      setProvider(result.provider ?? 'AI');
      setArticles((previous) => ({
        ...previous,
        [category.id]: nextArticles,
      }));
    } catch (fetchError) {
      setError('기사를 불러오지 못했습니다. 배포 환경의 OPENAI_API_KEY 또는 GEMINI_API_KEY 설정을 확인해주세요.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!articles[activeCategory.id]) {
      getLatestNews(activeCategory);
    }
  }, [activeCategory.id]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">
            <Search size={21} />
          </span>
          <div>
            <h1>Academic Insight Hub</h1>
            <p>{dateLabel} 기준 큐레이션</p>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="refresh-button" type="button" onClick={() => getLatestNews(activeCategory)} disabled={loading}>
            <RefreshCw size={17} className={loading ? 'spin' : ''} />
            업데이트
          </button>
        </div>
      </header>

      <main className="layout">
        <nav className="sidebar" aria-label="카테고리">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            const isActive = activeCategory.id === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={isActive ? 'category-button active' : 'category-button'}
              >
                <Icon size={19} />
                <span>{category.name}</span>
              </button>
            );
          })}
        </nav>

        <section className="content">
          <div className="report-hero">
            <div className="report-title">
              <ActiveIcon size={34} />
              <div>
                <h2>{activeCategory.name} 최신 리포트</h2>
                <p>분석 대상: {activeCategory.sources} · 제공: {provider}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="notice" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="loading-state">
              <RefreshCw size={36} className="spin" />
              <p>최신 학술 뉴스를 검색하고 한국어로 요약하는 중입니다...</p>
            </div>
          ) : (
            <div className="article-list">
              {currentArticles.map((article, index) => (
                <article className="article-card" key={`${article.url}-${index}`}>
                  <div className="article-meta">
                    <span>{article.source}</span>
                    <a href={article.url} target="_blank" rel="noreferrer" aria-label="원문 열기">
                      <ExternalLink size={17} />
                    </a>
                  </div>
                  <h3>{article.title}</h3>
                  <p className="original-title">{article.originalTitle}</p>
                  <p className="summary">{article.summary}</p>
                  <a className="article-link" href={article.url} target="_blank" rel="noreferrer">
                    원문 보기
                    <ChevronRight size={17} />
                  </a>
                </article>
              ))}
              {currentArticles.length === 0 && (
                <div className="empty-state">
                  <p>아직 표시할 기사가 없습니다.</p>
                  <button type="button" onClick={() => getLatestNews(activeCategory)}>
                    지금 불러오기
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
