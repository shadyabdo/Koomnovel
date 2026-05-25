import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, Star, Clock, Filter, BookOpen, ChevronRight, ChevronLeft, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Novel } from '../types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NovelGrid from './NovelGrid';
import LatestChapters from './LatestChapters';
import ReadingHistory from './ReadingHistory';

export default function Home() {
  useDocumentTitle('الرئيسية');
  const [topNovels, setTopNovels] = useState<Novel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [chapterCounts, setChapterCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    async function fetchTopNovels() {
      try {
        const q = query(collection(db, 'novels'), orderBy('rating', 'desc'), limit(5));
        const snap = await getDocs(q);
        const data = snap.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          title: doc.data().name || doc.data().title,
          coverImage: (doc.data().coverImages && Array.isArray(doc.data().coverImages)) ? doc.data().coverImages[0] : doc.data().coverImage
        })) as Novel[];
        setTopNovels(data);

        // Fetch chapter counts for these novels
        const counts: Record<string, number> = {};
        for (const novel of data) {
          const chaptersSnap = await getDocs(collection(db, `novels/${novel.id}/chapters`));
          counts[novel.id] = chaptersSnap.size;
        }
        setChapterCounts(counts);
      } catch (err) {
        console.error(err);
      }
    }
    fetchTopNovels();
  }, []);

  useEffect(() => {
    if (topNovels.length === 0) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % topNovels.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [topNovels]);

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % topNovels.length);
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + topNovels.length) % topNovels.length);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12" dir="rtl">
      {/* Disclaimer Banner */}
      <div className="max-w-5xl mx-auto mb-10 px-2 md:px-0">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#2a2a2a] via-[#333333] to-[#2a2a2a] border border-primary/30 rounded-2xl p-4 md:p-5 flex items-center justify-center gap-4 md:gap-5 shadow-[0_0_30px_rgba(255,255,255,0.02)]">
          {/* Subtle top highlight */}
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          
          <div className="relative z-10 bg-primary/10 p-2 md:p-2.5 rounded-xl shrink-0 border border-primary/20 shadow-inner">
             <Info size={22} className="text-primary drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]" />
          </div>
          <p className="relative z-10 text-white font-black text-xs md:text-sm text-center tracking-widest leading-relaxed drop-shadow-md uppercase">
            هذه مدونة شخصية وليست تابعة لأي نشاط تجاري بأي شكل من الأشكال
          </p>
          
          {/* Background glows */}
          <div className="absolute -right-8 -top-8 w-24 h-24 bg-primary/20 blur-[40px] rounded-full" />
          <div className="absolute -left-8 -bottom-8 w-24 h-24 bg-primary/20 blur-[40px] rounded-full" />
        </div>
      </div>

      <div className="flex justify-start mb-6 max-w-5xl mx-auto">
        <h2 className="text-xl md:text-2xl font-black text-white/90 font-sans border-r-4 border-white pr-4">إختيار المحرر</h2>
      </div>
      
      {/* Hero Slider Section - Reduced size by ~20% */}
      <section className="relative h-auto mb-12 md:mb-20 group max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          {topNovels.length > 0 ? (
            <motion.div
              key={topNovels[currentIndex].id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.6 }}
              className="relative w-full md:aspect-[21/9] min-h-[450px] md:min-h-[380px] rounded-[1.5rem] md:rounded-[2rem] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.6)] border border-white/5 bg-[#212121] flex flex-col md:flex-row"
            >
              {/* carbon fiber background or solid background */}
              <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-transparent via-[#212121]/90 to-[#212121]" />

              {/* Poster Image (Right in RTL) */}
              <div className="w-full md:w-[32%] relative h-[200px] md:h-full flex items-center justify-center p-4 md:p-8 z-10">
                 <div className="relative w-full h-full md:h-auto md:aspect-[2/3] max-w-[140px] md:max-w-[200px]">
                    <Link to={`/novel/${topNovels[currentIndex].id}`}>
                      <img 
                        src={topNovels[currentIndex].coverImage || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=1600&auto=format&fit=crop'} 
                        className="w-full h-full object-cover rounded-xl md:rounded-2xl shadow-[0_25px_50px_rgba(0,0,0,0.8)] hover:scale-105 transition-transform duration-500 border border-white/10"
                        alt={topNovels[currentIndex].title}
                      />
                    </Link>
                 </div>
              </div>

              {/* Content Area (Left/Middle in RTL) */}
              <div className="flex-1 relative z-10 flex flex-col justify-center p-4 md:p-12 text-right">
                <div className="flex items-center justify-start gap-4 mb-2 md:mb-4">
                   <h1 className="text-xl md:text-5xl font-black text-white tracking-tight leading-tight">
                    {topNovels[currentIndex].title}
                  </h1>
                  {topNovels[currentIndex].createdAt && (
                    <span className="text-amber-500 font-bold bg-amber-500/10 px-2 md:px-3 py-1 rounded-lg text-[10px] md:text-sm shrink-0">
                      {(() => {
                        const date = topNovels[currentIndex].createdAt;
                        if (!date) return '';
                        if (typeof (date as any).toDate === 'function') {
                          return (date as any).toDate().getFullYear();
                        }
                        const d = new Date(date as any);
                        return isNaN(d.getTime()) ? '' : d.getFullYear();
                      })()}
                    </span>
                  )}
                </div>

                <div className="space-y-2 md:space-y-4 mb-4 md:mb-8">
                  <div className="flex items-start justify-start gap-3">
                    <span className="text-white/40 text-[10px] md:text-sm font-bold whitespace-nowrap pt-1">نبذة :</span>
                    <p className="text-white/70 text-[10px] md:text-sm leading-relaxed max-w-xl line-clamp-2 md:line-clamp-3">
                      {topNovels[currentIndex].description || "رواية مشوقة تأخذك في رحلة إلى عوالم مذهلة."}....
                    </p>
                  </div>

                  <div className="flex items-center justify-start gap-3 text-[10px] md:text-sm">
                    <span className="text-white/40 font-bold">الحالة :</span>
                    <span className="text-white/90 font-bold">
                       {topNovels[currentIndex].status === 'completed' ? 'مكتملة' : 'مستمرة'}
                    </span>
                  </div>

                  <div className="flex items-center justify-start gap-3 text-[10px] md:text-sm">
                    <span className="text-white/40 font-bold">عدد الفصول :</span>
                    <span className="text-white/90 font-bold">
                       {chapterCounts[topNovels[currentIndex].id] || 0} فصل
                    </span>
                  </div>
                </div>

                {/* Genre Tags */}
                <div className="flex items-center justify-start gap-1.5 md:gap-3 flex-wrap">
                   {(topNovels[currentIndex].genres || []).slice(0, 3).map((tag: string) => (
                     <span key={tag} className="bg-white/5 backdrop-blur-md px-3 md:px-6 py-1 md:py-2 rounded-lg md:rounded-xl text-white font-bold text-[8px] md:text-[10px] uppercase tracking-widest border border-white/5 hover:bg-amber-500 hover:text-black transition-all cursor-default">
                       {tag}
                     </span>
                   ))}
                </div>
              </div>

              {/* Rating Star (Top Left) */}
              <div className="absolute top-4 left-4 md:top-6 md:left-6 flex flex-col items-center justify-center z-10 opacity-80">
                <div className="relative">
                  <Star className="text-amber-400 fill-amber-400 w-8 h-8 md:w-14 md:h-14" />
                  <span className={`absolute inset-0 flex items-center justify-center font-black text-black pt-1 ${
                    (topNovels[currentIndex].rating !== undefined && topNovels[currentIndex].rating !== null && !isNaN(Number(topNovels[currentIndex].rating))) 
                    ? 'text-[10px] md:text-lg' 
                    : 'text-[6px] md:text-[7px] leading-tight px-1 text-center font-bold'
                  }`}>
                    {(topNovels[currentIndex].rating !== undefined && topNovels[currentIndex].rating !== null && !isNaN(Number(topNovels[currentIndex].rating))) 
                      ? Number(topNovels[currentIndex].rating).toFixed(1)
                      : 'موصى به'}
                  </span>
                </div>
              </div>

              {/* Slider Dots */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-3 z-20">
                {topNovels.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentIndex(i)}
                    className={`h-2 rounded-full transition-all duration-300 ${i === currentIndex ? 'w-8 bg-amber-400' : 'w-2 bg-white/20 hover:bg-white/40'}`}
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="h-[380px] w-full flex items-center justify-center bg-[#212121] rounded-[2rem] border border-white/5">
               <div className="w-12 h-12 border-4 border-white/10 border-t-amber-500 rounded-full animate-spin" />
            </div>
          )}
        </AnimatePresence>
      </section>

      {/* Last Read Section - Narrow & Dynamic */}
      <section className="mb-24 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8 border-r-4 border-white/5 pr-6">
          <h2 className="text-xl font-black tracking-tighter text-white uppercase">آخر ما قرأت</h2>
          <div className="h-px flex-grow bg-white/5 mx-6" />
        </div>
        <ReadingHistory />
      </section>

      {/* Main Content Grid */}
      <div className="space-y-24">
        <section>
          <div className="flex justify-between items-center mb-6 md:mb-10 border-r-4 border-primary pr-4 md:pr-6">
            <h2 className="text-xl md:text-3xl font-black tracking-tighter text-white uppercase">أحدث الإصدارات</h2>
            <Link to="/genres" className="text-[9px] md:text-[11px] font-black text-white/80 hover:text-primary transition-colors tracking-widest uppercase">تصفح الكل</Link>
          </div>
          <div className="space-y-8 md:space-y-12">
            <NovelGrid limitCount={5} sortKey="createdAt" />
            <div className="flex justify-center pt-2 md:pt-4">
              <Link 
                to="/genres" 
                className="group flex items-center gap-3 px-6 md:px-8 py-3 md:py-4 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl text-[9px] md:text-[11px] font-black text-white/60 hover:text-white hover:bg-white/10 transition-all uppercase tracking-widest"
              >
                <span>عرض جميع الروايات</span>
                <ChevronLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>

        <section>
          <div className="flex justify-between items-center mb-6 md:mb-10 border-r-4 border-primary pr-4 md:pr-6">
            <h2 className="text-xl md:text-3xl font-black tracking-tighter text-white uppercase">مقترحات لك</h2>
            <Link to="/genres" className="text-[9px] md:text-[11px] font-black text-white/80 hover:text-primary transition-colors tracking-widest uppercase">الأعلى تقييماً</Link>
          </div>
          <NovelGrid limitCount={5} sortKey="rating" />
        </section>

        <section>
          <div className="flex justify-between items-center mb-6 md:mb-10 border-r-4 border-primary pr-4 md:pr-6">
            <h2 className="text-xl md:text-3xl font-black tracking-tighter text-white uppercase">أحدث الفصول</h2>
            <Link to="/archive" className="text-[9px] md:text-[11px] font-black text-white/80 hover:text-primary transition-colors tracking-widest uppercase">الأرشيف</Link>
          </div>
          <LatestChapters />
        </section>
      </div>
    </div>
  );
}
