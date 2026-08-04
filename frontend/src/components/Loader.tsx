import React from 'react';

interface LoaderProps {
  lang: 'th' | 'en';
}

export const Loader: React.FC<LoaderProps> = ({ lang }) => {
  return (
    <div className="loader-container card">
      <div className="loader-spinner"></div>
      <p className="loader-text">
        {lang === 'th' 
          ? 'กำลังประมวลผลเปรียบเทียบรายวิชา...' 
          : 'Comparing course contents...'}
      </p>
      <p className="loader-subtext">
        {lang === 'th'
          ? 'ระบบกำลังคำนวณเวกเตอร์ด้วยโมเดล BERT (MiniLM) และจับคู่คำอธิบายเพื่อผลลัพธ์ที่ดีที่สุด'
          : 'Calculating embeddings with BERT model and matching course context for optimal results.'}
      </p>
    </div>
  );
};
