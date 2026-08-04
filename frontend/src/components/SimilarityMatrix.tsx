import React from 'react';
import { BarChart3 } from 'lucide-react';

interface MatrixRow {
  course_id: string;
  matched_words: string[];
  overlap: number;
}

interface SimilarityMatrixProps {
  lang: 'th' | 'en';
  queryTokens: string[];
  matrix: MatrixRow[];
}

export const SimilarityMatrix: React.FC<SimilarityMatrixProps> = ({
  lang,
  queryTokens,
  matrix
}) => {
  if (!queryTokens || queryTokens.length === 0) return null;

  return (
    <div className="card matrix-card">
      <h2 className="section-title">
        <BarChart3 size={22} className="text-primary" />
        <span>
          {lang === 'th'
            ? '📊 ตารางวิเคราะห์ความสอดคล้องของคำ (Word Matching Matrix)'
            : '📊 Word Matching Matrix Analysis'}
        </span>
      </h2>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
        {lang === 'th'
          ? 'วิเคราะห์คำต่อคำตามบริบท (Contextual Embeddings) โดยเปรียบเทียบคำหลักของรายวิชาค้นหา (c1) กับรายวิชาแนะนำ (c2-c6)'
          : 'Word-by-word contextual analysis comparing search course tokens (c1) with recommendations (c2-c6)'}
      </p>

      <div className="matrix-wrapper">
        <table className="matrix-table">
          <thead>
            <tr>
              <th className="col-course">
                {lang === 'th' ? 'รายวิชา (Row)' : 'Course (Row)'}
              </th>
              {queryTokens.map((_, i) => (
                <th key={i} style={{ textAlign: 'center' }}>w{i + 1}</th>
              ))}
              <th style={{ textAlign: 'center' }}>Overlap (%)</th>
            </tr>
          </thead>
          <tbody>
            {/* แถว c1 (วิชาที่ค้นหา) */}
            <tr className="row-query">
              <td className="col-course">
                {lang === 'th' ? 'c1 (วิชาที่ค้นหา)' : 'c1 (Query Course)'}
              </td>
              {queryTokens.map((token, i) => (
                <td key={i} style={{ textAlign: 'center' }}>{token}</td>
              ))}
              <td className="matrix-overlap">100.00%</td>
            </tr>

            {/* แถววิชาแนะนำอื่น ๆ c2-c6 */}
            {matrix.map((row, index) => (
              <tr key={row.course_id}>
                <td className="col-course">
                  c{index + 2} ({row.course_id})
                </td>
                {row.matched_words.map((word, wIdx) => {
                  const isMatch = word !== '-';
                  return (
                    <td
                      key={wIdx}
                      className={isMatch ? 'matrix-cell-match' : 'matrix-cell-empty'}
                    >
                      {word}
                    </td>
                  );
                })}
                <td className="matrix-overlap" style={{ fontWeight: 700 }}>
                  {row.overlap.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
