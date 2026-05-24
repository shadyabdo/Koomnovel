import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { collection, getDocs, query, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Novel } from '../types';
import NovelCard from './NovelCard';
import { Filter, Search as SearchIcon, Star, ChevronDown, Layers, Activity } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { motion, AnimatePresence } from 'motion/react';

function CustomSelect({ 
  label, 
  value, 
  options, 
  onChange, 
  icon: Icon,
  multi = false
}: { 
  label: string, 
  value: any, 
  options: { label: string, value: string }[], 
  onChange: (val: any) => void,
  icon?: any,
  multi?: boolean
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSelected = (val: string) => {
    if (multi) return Array.isArray(value) && value.includes(val);
    return value === val;
  };

  const handleSelect = (val: string) => {
    if (multi) {
      const current = Array.isArray(value) ? value : [];
      if (val === 'الكل') {
        onChange(['الكل']);
      } else {
        const withoutAll = current.filter(v => v !== 'الكل');
        if (withoutAll.includes(val)) {
          const next = withoutAll.filter(v => v !== val);
          onChange(next.length === 0 ? ['الكل'] : next);
        } else {
          onChange([...withoutAll, val]);
        }
      }
    } else {
      onChange(val);
      setIsOpen(false);
    }
  };

  const getLabel = () => {
    if (multi) {
      if (!Array.isArray(value) || value.includes('الكل')) return options[0].label;
      if (value.length === 1) return options.find(o => o.value === value[0])?.label || value[0];
      return `${value.length} مختار`;
    }
    return options.find(o => o.value === value)?.label || value;
  };

  return (
    <div className="relative flex-1 min-w-[160px] overflow-visible" ref={containerRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-3 bg-white/[0.03] border rounded-2xl px-4 py-3 transition-all duration-300 ${
          isOpen ? 'border-white/20 bg-white/[0.06] shadow-lg' : 'border-white/5 hover:bg-white/[0.06] hover:border-white/10'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
            {Icon && <Icon size={14} className={isOpen ? 'text-white' : 'text-white/40'} />}
          </div>
          <div className="text-right overflow-hidden">
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest leading-none mb-1.5 truncate">{label}</p>
            <p className="text-white font-bold text-xs leading-none truncate">{getLabel()}</p>
          </div>
        </div>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0">
           <ChevronDown size={14} className="text-white/30" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full left-0 sm:left-auto sm:right-0 mt-3 z-[9999] bg-[#141414] border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-2xl w-full sm:w-[450px] md:w-[600px]"
          >
            <div className="max-h-[70vh] overflow-y-auto custom-scrollbar p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className={`w-full text-right px-4 py-3 rounded-xl text-[11px] font-bold transition-all flex items-center justify-between group h-full ${
                    isSelected(opt.value) 
                    ? 'bg-white text-black' 
                    : 'bg-white/[0.02] text-white/40 border border-white/5 hover:bg-white/5 hover:text-white hover:border-white/10'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected(opt.value) && (
                    <div className="w-1.5 h-1.5 rounded-full bg-black shrink-0 ml-2"></div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Genres() {
  useDocumentTitle('المكتبة - Novella');
  const { search } = useLocation();
  const queryParams = new URLSearchParams(search);
  const initialSearch = queryParams.get('q') || '';

  const [novels, setNovels] = useState<Novel[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  
  // Staging state for filters
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['الكل']);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(['الكل']);
  const [searchQuery, setSearchQuery] = useState(initialSearch);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const catSnap = await getDocs(collection(db, 'categories'));
        const cats = Array.from(new Set(catSnap.docs.map(doc => doc.data().name?.trim()))).filter(Boolean) as string[];
        setCategories(cats.sort());

        const novelSnap = await getDocs(query(collection(db, 'novels'), limit(200)));
        const novelData = novelSnap.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            ...d,
            title: d.name || d.title,
            rating: d.rating || d.score || 0,
            status: d.status || d.state || 'مستمر',
            createdAt: d.createdAt?.toDate?.() || d.created_at?.toDate?.() || new Date(),
          };
        }) as Novel[];
        setNovels(novelData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const statuses = ['الكل', 'مستمر', 'مكتمل', 'متوقفة'];

  const filteredNovels = novels
    .filter(n => {
      // Category check
      const cats = (n as any).categories || n.genres || [];
      const matchesCategory = selectedCategories.includes('الكل') || 
                             selectedCategories.some(c => cats.includes(c));

      // Status check
      const matchesStatus = selectedStatuses.includes('الكل') || 
                           selectedStatuses.includes(n.status || '');

      // Search check
      const matchesSearch = (n.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
        (n.author || '').toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesStatus && matchesSearch;
    })
    .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));

  return (
    <div className="max-w-7xl mx-auto px-6 py-20" dir="rtl">
      {/* Hero-style Filter Section */}
      <div className="mb-16 relative z-10">
        <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-4 md:p-6 backdrop-blur-3xl shadow-2xl relative">
          <div className="grid gap-4">
            <div className="relative">
              <SearchIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="البحث"
                className="w-full rounded-[28px] border border-white/10 bg-[#141414] py-4 pr-4 pl-12 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-white/20 focus:bg-white/5"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <CustomSelect
                label="النوع"
                value={selectedStatuses}
                multi
                options={statuses.map(s => ({ label: s, value: s }))}
                onChange={setSelectedStatuses}
                icon={Activity}
              />
              <CustomSelect
                label="التصنيفات"
                value={selectedCategories}
                multi
                options={[
                  { label: 'جميع التصنيفات', value: 'الكل' },
                  ...categories.map(c => ({ label: c, value: c }))
                ]}
                onChange={setSelectedCategories}
                icon={Layers}
              />
            </div>
          </div>

          {selectedCategories.length > 0 && !selectedCategories.includes('الكل') && (
            <div className="mt-6 flex flex-wrap gap-3">
              {selectedCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    const next = selectedCategories.filter(cat => cat !== category);
                    setSelectedCategories(next.length === 0 ? ['الكل'] : next);
                  }}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] font-black uppercase tracking-[0.25em] text-white/70 transition hover:bg-white/[0.08] hover:text-white"
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results Main Area */}
      <div className="relative z-10">
        <div className="flex justify-between items-center mb-10 px-2">
            <h2 className="text-white/40 font-black text-[10px] uppercase tracking-[0.3em] flex items-center gap-3">
              النتائج المموهة
              <span className="w-1.5 h-1.5 rounded-full bg-white/20"></span>
              <span className="text-white">{filteredNovels.length} رواية</span>
            </h2>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-48 gap-6">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-white/5 rounded-full"></div>
                <div className="absolute inset-0 w-16 h-16 border-4 border-t-white rounded-full animate-spin"></div>
              </div>
              <span className="text-xs font-black text-white/20 uppercase tracking-[0.4em] animate-pulse">Syncing Database...</span>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredNovels.length > 0 ? (
              <motion.div 
                layout
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6"
              >
                {filteredNovels.map((novel, index) => (
                  <motion.div 
                    key={novel.id}
                    layout
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: (index % 12) * 0.05, duration: 0.5 }}
                  >
                    <NovelCard novel={novel} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-48 bg-white/[0.01] rounded-[4rem] border-2 border-dashed border-white/5 backdrop-blur-sm"
              >
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8">
                    <Filter size={40} className="text-white/20" />
                  </div>
                  <h3 className="text-white font-black text-2xl mb-3">لا توجد نتائج مطابقة</h3>
                  <p className="text-white/20 text-sm max-w-sm mx-auto mb-10 leading-relaxed font-bold">
                    لم نجد أي روايات مطابقة. حاول تغيير الخيارات أو مسح البحث.
                  </p>
                  <button 
                  onClick={() => { 
                    setSelectedCategories(['الكل']); 
                    setSelectedStatuses(['الكل']); 
                    setSearchQuery('');
                  }}
                  className="px-10 py-4 border border-white/20 rounded-2xl text-xs font-black text-white hover:bg-white hover:text-black transition-all uppercase tracking-[0.2em]"
                  >
                    إعادة ضبط
                  </button>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}



