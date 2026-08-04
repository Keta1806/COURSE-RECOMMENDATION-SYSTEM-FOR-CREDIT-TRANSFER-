import React from 'react';
import { Award, Percent, BookOpen } from 'lucide-react';

interface RecommendedCourse {
  course_id: string;
  course_name: string;
  similarity: number;
  overlap_pct: number;
  description: string;
}

interface ResultsDisplayProps {
  lang: 'th' | 'en';
  courseCode?: string;
  courseName?: string;
  queryTextRaw?: string;
  results: RecommendedCourse[];
}

export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  lang,
  courseCode,
  courseName,
  queryTextRaw,
  results
}) => {
  return (
    <div className="results-grid">
      {/* ฝั่งซ้าย: สรุปหัวข้อคำค้นหา */}
      <div className="card query-summary-card">
        <div className="query-summary-header">
          {lang === 'th' ? 'ข้อมูลที่ใช้ค้นหา' : 'Search Query Source'}
        </div>
        <div className="query-summary-title">
          {courseCode ? (
            <>
              {lang === 'th' ? 'รหัสวิชา' : 'Course ID'}: {courseCode}
              {courseName && ` — ${courseName}`}
            </>
          ) : (
            lang === 'th' ? 'ค้นหาด้วยคำอธิบายวิชา' : 'Search by Description'
          )}
        </div>
        {queryTextRaw && (
          <div className="query-summary-desc">
            <p>{queryTextRaw}</p>
          </div>
        )}
      </div>

      {/* ฝั่งขวา: รายชื่อวิชาแนะนำ */}
      <div className="recommendations-section">
        <h2 className="section-title">
          <Award size={22} className="text-primary" />
          <span>
            {lang === 'th' ? 'รายวิชาแนะนำ (Top 5)' : 'Recommended Courses (Top 5)'}
          </span>
        </h2>

        {results.length > 0 ? (
          results.map((course, index) => {
            const rank = index + 1;
            return (
              <div key={course.course_id} className={`card course-card rank-${rank}`}>
                {/* ลำดับที่ */}
                <div className="badge-rank">{rank}</div>

                <div className="course-header">
                  <span className="course-code">{course.course_id}</span>
                  <h3 className="course-name">{course.course_name}</h3>
                </div>

                {/* ตัวเลขวัดความสอดคล้อง */}
                <div className="metrics-container">
                  <div className="metric-box">
                    <BookOpen size={16} className="text-primary" />
                    <span className="metric-label">Cosine Similarity:</span>
                    <span className="metric-value">{course.similarity.toFixed(4)}</span>
                  </div>
                  <div className="metric-box">
                    <Percent size={16} className="text-success" />
                    <span className="metric-label">Overlap Score:</span>
                    <span className="metric-value">{course.overlap_pct.toFixed(2)}%</span>
                  </div>
                </div>

                {/* รายละเอียดวิชา */}
                <div className="course-desc">
                  <p>{course.description}</p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <p>{lang === 'th' ? 'ไม่พบวิชาแนะนำที่ตรงตามเงื่อนไข' : 'No recommended courses found.'}</p>
          </div>
        )}
      </div>
    </div>
  );
};
