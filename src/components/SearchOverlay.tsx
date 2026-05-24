import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Star, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { collection, query, getDocs, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Novel } from '../types';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Novel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const TRENDING_SEARCHES = ['أكشن', 'رومانسية', 'خيال', 'مغامرة', 'دراما'];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setSearchTerm('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.trim().length > 1) {
        setIsLoading(true);
        try {
          const novelsRef = collection(db, 'novels');
          const q = query(novelsRef, limit(30)); 
          const snap = await getDocs(q);
          const allNovels = snap.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            title: doc.data().name || doc.data().title,
            coverImage: (doc.data().coverImages && Array.isArray(doc.data().coverImages)) ? doc.data().coverImages[0] : doc.data().coverImage
          })) as Novel[];

          const filtered = allNovels.filter(n => 
            n.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            n.author?.toLowerCase().includes(searchTerm.toLowerCase())
          );
          setResults(filtered);
        } catch (error) {
          console.error("Search error:", error);
        } finally {
          setIsLoading(false);
        }
      } else {
        setResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  const handleResultClick = (novelId: string) => {
    navigate(`/novel/${novelId}`);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[190]"
          />
          
          {/* Top Dropdown Search Bar */}
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 right-0 bg-[#212121] border-b border-white/10 z-[200] shadow-2xl"
            dir="rtl"
          >
            <div className="max-w-4xl mx-auto px-6 py-6 pb-8">
              <div className="flex items-center gap-4">
                <div className="relative flex-1 group">
                  <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors" size={20} />
                  <input 
                    ref={inputRef}
                    type="text"
                    placeholder="ابحث عن رواية، مؤلف، أو تصنيف..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-4 pr-12 pl-4 text-lg font-bold text-white focus:outline-none focus:border-white transition-all placeholder:text-white/10"
                  />
                  {isLoading && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2">
                      <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                <button 
                  onClick={onClose}
                  className="p-3 rounded-xl bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors border border-white/5"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Results Container */}
              <AnimatePresence>
                {(results.length > 0 || (searchTerm.length > 1 && !isLoading)) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-6 overflow-hidden"
                  >
                    <div className="max-h-[50vh] overflow-y-auto custom-scrollbar pr-2 py-1 space-y-2">
                       {results.length > 0 ? (
                         results.map((novel) => (
                           <div
                             key={novel.id}
                             onClick={() => handleResultClick(novel.id)}
                             className="group flex items-center gap-4 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.05] transition-all cursor-pointer hover:border-white/30"
                           >
                             <div className="w-12 h-16 shrink-0 rounded-lg overflow-hidden border border-white/10 shadow-lg">
                               <img src={novel.coverImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="" />
                             </div>
                             <div className="flex-1 text-right">
                               <h4 className="text-white font-bold group-hover:text-amber-500 transition-colors line-clamp-1">{novel.title}</h4>
                               <div className="flex items-center gap-3 mt-1">
                                 <span className="text-white/30 text-[10px] font-bold uppercase truncate max-w-[150px]">{novel.author || 'Author'}</span>
                                 <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded text-[10px]">
                                   <Star className="text-amber-400 fill-amber-400" size={10} />
                                   <span className="text-amber-500 font-black">{Number(novel.rating || 0).toFixed(1)}</span>
                                 </div>
                               </div>
                             </div>
                             <BookOpen size={16} className="text-white/10 group-hover:text-amber-500 transition-colors ml-2" />
                           </div>
                         ))
                       ) : (
                         <div className="text-center py-10 bg-white/[0.02] rounded-2xl border border-dashed border-white/10 text-white/20 text-sm font-bold">
                           لم نجد نتائج مطابقة لـ "{searchTerm}"
                         </div>
                       )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>

  );
}
