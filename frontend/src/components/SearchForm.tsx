import React, { useState, useEffect, useRef } from 'react';
import { Search, BookOpen, AlertCircle } from 'lucide-react';

interface AutocompleteItem {
  course_id: string;
  course_name: string;
  name_full: string;
}

interface SearchFormProps {
  lang: 'th' | 'en';
  onSearch: (data: { courseCode: string; courseName: string; userDesc: string }) => void;
  apiBase: string;
}

export const SearchForm: React.FC<SearchFormProps> = ({ lang, onSearch, apiBase }) => {
  const [searchValue, setSearchValue] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [userDesc, setUserDesc] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close autocomplete dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch suggestions when query changes (Debounced representation)
  useEffect(() => {
    if (searchValue.trim().length < 1) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const response = await fetch(`${apiBase}/api/search-course`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lang, query: searchValue.trim() })
        });
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data.results || []);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchValue, lang, apiBase]);

  const handleSelectSuggestion = (item: AutocompleteItem) => {
    setSearchValue(item.name_full);
    setCourseCode(item.course_id);
    setCourseName(item.course_name);
    setShowDropdown(false);
    setErrorMsg('');
  };

  const handleSearchValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
    setCourseCode('');
    setCourseName('');
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const isSearchFilled = searchValue.trim() !== '';
    const isDescFilled = userDesc.trim() !== '';

    if (!isSearchFilled && !isDescFilled) {
      setErrorMsg(
        lang === 'th'
          ? 'กรุณากรอกข้อมูลในช่องทางใดช่องทางหนึ่ง'
          : 'Please fill in at least one search field'
      );
      return;
    }

    if (isSearchFilled && isDescFilled) {
      setErrorMsg(
        lang === 'th'
          ? 'กรุณาเลือกกรอกข้อมูลเพียง 1 ช่องทางเท่านั้น (ค้นหาจากวิชา หรือ คำอธิบายรายวิชา)'
          : 'Please fill in only one search field (Course search OR Description)'
      );
      return;
    }

    setErrorMsg('');
    
    // If user filled course name manually without picking autocomplete
    let finalCode = courseCode;
    let finalName = courseName;
    if (isSearchFilled && !courseCode) {
      finalName = searchValue;
    }

    onSearch({
      courseCode: finalCode,
      courseName: finalName,
      userDesc: isDescFilled ? userDesc : ''
    });
  };

  return (
    <div className="search-dashboard card">
      {errorMsg && (
        <div className="warning-alert">
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* ค้นหาจากรหัส/ชื่อวิชา */}
        <div className="form-group" ref={dropdownRef}>
          <label className="form-label">
            <Search size={18} className="text-primary" />
            <span>
              {lang === 'th' ? 'ค้นหาจากรหัสวิชาหรือชื่อวิชา' : 'Search by Course ID or Name'}
            </span>
          </label>
          <input
            type="text"
            className="form-input"
            value={searchValue}
            onChange={handleSearchValueChange}
            placeholder={
              lang === 'th'
                ? 'เช่น CS101 หรือ ฐานข้อมูล'
                : 'e.g., CS101 or Database'
            }
            autoComplete="off"
            disabled={userDesc.trim() !== ''}
          />
          <span className="helper-text">
            {lang === 'th'
              ? 'พิมพ์รหัสวิชา หรือชื่อวิชา (จะแสดงรายชื่อเสนอแนะ)'
              : 'Type course ID or name (suggestions will appear)'}
          </span>

          {showDropdown && (suggestions.length > 0 || isLoadingSuggestions) && (
            <div className="autocomplete-dropdown">
              {isLoadingSuggestions ? (
                <div className="autocomplete-loading">
                  {lang === 'th' ? 'กำลังโหลดคำแนะนำ...' : 'Loading suggestions...'}
                </div>
              ) : (
                suggestions.map((item) => (
                  <div
                    key={item.course_id}
                    className="autocomplete-item"
                    onClick={() => handleSelectSuggestion(item)}
                  >
                    <span className="autocomplete-item-name">{item.course_name}</span>
                    <span className="autocomplete-item-id">{item.course_id}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="divider">
          {lang === 'th' ? 'หรือ' : 'OR'}
        </div>

        {/* ค้นหาจากคำอธิบายรายวิชา */}
        <div className="form-group">
          <label className="form-label">
            <BookOpen size={18} className="text-primary" />
            <span>
              {lang === 'th' ? 'ค้นหาจากคำอธิบายรายวิชา (Syllabus)' : 'Search by Course Description (Syllabus)'}
            </span>
          </label>
          <textarea
            className="form-input form-textarea"
            value={userDesc}
            onChange={(e) => {
              setUserDesc(e.target.value);
              setErrorMsg('');
            }}
            placeholder={
              lang === 'th'
                ? 'เช่น การเขียนโปรแกรมเบื้องต้น โครงสร้างข้อมูล อัลกอริทึม...'
                : 'e.g., Introduction to programming, data structures, algorithms...'
            }
            disabled={searchValue.trim() !== ''}
          />
          <span className="helper-text">
            {lang === 'th'
              ? 'คัดลอกรายละเอียดรายวิชาจากหลักสูตรของคุณมาวางเพื่อเปรียบเทียบหาตัวเลือกที่ใกล้เคียงที่สุด'
              : 'Paste your syllabus details here to compare and find the closest matches'}
          </span>
        </div>

        <button type="submit" className="btn">
          <span>{lang === 'th' ? 'เริ่มค้นหา' : 'Start Search'}</span>
        </button>
      </form>
    </div>
  );
};
