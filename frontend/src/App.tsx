import { useState, useEffect } from 'react';
import { SearchForm } from './components/SearchForm';
import { ResultsDisplay } from './components/ResultsDisplay';
import { SimilarityMatrix } from './components/SimilarityMatrix';
import { Loader } from './components/Loader';
import { GraduationCap, Sun, Moon, ArrowLeft, AlertCircle, Download } from 'lucide-react';

interface RecommendedCourse {
  course_id: string;
  course_name: string;
  similarity: number;
  overlap_pct: number;
  description: string;
}

interface MatrixRow {
  course_id: string;
  matched_words: string[];
  overlap: number;
}

interface SearchResponse {
  course_code: string;
  course_name: string;
  user_desc: string;
  query_text_raw: string;
  query_tokens: string[];
  results: RecommendedCourse[];
  matrix: MatrixRow[];
}

const API_BASE = 'http://localhost:5000';

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lang, setLang] = useState<'th' | 'en'>('th');
  const [page, setPage] = useState<'search' | 'results'>('search');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // ผลลัพธ์ที่ได้จาก API
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);

  // สลับธีมสว่าง/มืด
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSearch = async (searchParams: {
    courseCode: string;
    courseName: string;
    userDesc: string;
  }) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch(`${API_BASE}/api/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          courseCode: searchParams.courseCode,
          courseName: searchParams.courseName,
          userDesc: searchParams.userDesc
        })
      });

      if (!response.ok) {
        throw new Error(
          lang === 'th'
            ? 'การเชื่อมต่อเซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่อีกครั้ง'
            : 'Server connection error. Please try again.'
        );
      }

      const data: SearchResponse = await response.json();
      setSearchData(data);
      setPage('results');
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToSearch = () => {
    setPage('search');
    setSearchData(null);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="app-container">
      {/* ส่วนหัวของหน้าเว็บ */}
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={28} />
          </div>
          <div>
            <h1>
              {lang === 'th' ? 'ระบบแนะนำการเทียบโอน' : 'Credit Transfer System'}
            </h1>
            <p>
              {lang === 'th'
                ? 'วิเคราะห์ความสอดคล้องของรายวิชาด้วย AI'
                : 'AI-Powered Course Equivalence Analysis'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {/* ปุ่มสลับภาษา */}
          {page === 'search' && (
            <div className="lang-toggle" style={{ margin: 0 }}>
              <button
                type="button"
                className={`lang-btn ${lang === 'th' ? 'active' : ''}`}
                onClick={() => setLang('th')}
              >
                TH
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
          )}

          {/* ปุ่มสลับธีม */}
          <button onClick={toggleTheme} className="theme-toggle" title="Toggle Theme">
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </header>

      {/* ส่วนแจ้งเตือนกรณีเกิดข้อผิดพลาด */}
      {errorMsg && (
        <div className="warning-alert" style={{ maxWidth: '650px', margin: '20px auto' }}>
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ควบคุมการแสดงผลตามสเตตัสการโหลด และเพจที่ทำงานอยู่ */}
      {isLoading ? (
        <Loader lang={lang} />
      ) : page === 'search' ? (
        <SearchForm lang={lang} onSearch={handleSearch} apiBase={API_BASE} />
      ) : (
        searchData && (
          <div>
            {/* ผลการเปรียบเทียบวิชาแนะนำ */}
            <div className="results-header">
              <button onClick={handleBackToSearch} className="btn btn-secondary" style={{ width: 'auto' }}>
                <ArrowLeft size={18} />
                <span>{lang === 'th' ? 'กลับหน้าค้นหา' : 'Back to Search'}</span>
              </button>

              <button onClick={handlePrint} className="btn" style={{ width: 'auto', background: 'var(--success)', boxShadow: 'none' }}>
                <Download size={18} />
                <span>{lang === 'th' ? 'ดาวน์โหลดรายงาน (Print)' : 'Download Report (Print)'}</span>
              </button>
            </div>

            {/* แสดงผลการค้นหา */}
            <ResultsDisplay
              lang={lang}
              courseCode={searchData.course_code}
              courseName={searchData.course_name}
              queryTextRaw={searchData.query_text_raw}
              results={searchData.results}
            />

            {/* ตารางเมทริกซ์การเปรียบเทียบคำ */}
            <SimilarityMatrix
              lang={lang}
              queryTokens={searchData.query_tokens}
              matrix={searchData.matrix}
            />
          </div>
        )
      )}
    </div>
  );
}

export default App;
