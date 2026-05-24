import React, { useState, useEffect } from 'react';
import { collection, collectionGroup, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, ChevronLeft } from 'lucide-react';

export default function LatestChapters() {
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecentChapters() {
      try {
        setLoading(true);
        // Try with orderBy first to get real latest from DB
        let groupQ = query(collectionGroup(db, 'chapters'), orderBy('updatedAt', 'desc'), limit(50));
        let groupSnap;
        try {
          groupSnap = await getDocs(groupQ);
        } catch (indexError) {
          console.warn("LatestChapters index error, falling back:", indexError);
          groupQ = query(collectionGroup(db, 'chapters'), limit(100));
          groupSnap = await getDocs(groupQ);
        }

        const data = groupSnap.docs.map(doc => {
          const d = doc.data() as any;
          // Sub-collection path check: novels/ID/chapters/ID
          const pathSegments = doc.ref.path.split('/');
          const isSubCollection = pathSegments.length === 4 && pathSegments[0] === 'novels' && pathSegments[2] === 'chapters';
          
          if (!isSubCollection) return null;

          const parentNovelId = pathSegments[1];
          return {
            id: doc.id,
            novelId: parentNovelId,
            ...d,
            updatedAt: d.updatedAt?.toDate?.() || new Date(d.updatedAt) || new Date(),
          };
        }).filter(Boolean) as any[];

        // Sort in memory and unique by ID
        const uniqueData = Array.from(new Map(data.map(c => [c.id, c])).values());
        uniqueData.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
        
        setChapters(uniqueData.slice(0, 12));
      } catch (err) {
        console.error("Latest chapters fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchRecentChapters();
  }, []);

  const isRecent = (date: Date) => {
    const now = new Date();
    const fortyEightHoursInMs = 48 * 60 * 60 * 1000;
    return (now.getTime() - date.getTime()) < fortyEightHoursInMs;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-24 bg-white/5 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (chapters.length === 0) {
    return (
      <div className="py-20 text-center bg-white/5 rounded-[2.5rem] border border-white/5">
        <BookOpen size={48} className="mx-auto text-white/30 mb-4" />
        <h3 className="text-xl font-bold text-white/80">لا توجد فصول محدثة حالياً</h3>
        <p className="text-xs text-slate-500 mt-2">سيتم عرض أحدث الفصول المضافة هنا فور توفرها</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {chapters.map((chapter, idx) => (
        <Link
          key={`${chapter.id}-${idx}`}
          to={`/novel/${chapter.novelId}/reader/${chapter.id}`}
          className="group relative flex items-center p-4 bg-white/[0.03] border border-white/5 rounded-2xl hover:border-primary/30 hover:bg-white/[0.06] transition-all duration-300 overflow-hidden"
          dir="rtl"
        >
          {/* Decorative background element */}
          <div className="absolute -left-4 -top-4 w-12 h-12 bg-primary/10 blur-2xl rounded-full group-hover:bg-primary/20 transition-colors duration-500" />
          
          <div className="w-12 h-12 flex-shrink-0 bg-white/5 rounded-xl border border-white/10 flex items-center justify-center text-white/40 group-hover:text-primary group-hover:bg-primary/10 group-hover:border-primary/20 transition-all duration-300 shadow-inner">
            <BookOpen size={22} />
          </div>
          
          <div className="flex-1 px-4 min-w-0">
            <h4 className="font-bold text-white/90 group-hover:text-white transition-colors text-sm truncate leading-snug">
              {chapter.title || `فصل ${chapter.chapterNumber || chapter.order || ''}`}
            </h4>
            <div className="flex items-center gap-3 mt-1.5 opacity-60">
              <span className="text-[10px] font-medium flex items-center gap-1.5 text-white/70">
                <Clock size={10} className="text-primary/70" />
                {chapter.updatedAt.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
              </span>
              <div className="h-1 w-1 rounded-full bg-white/20" />
              {isRecent(chapter.updatedAt) ? (
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-tight animate-pulse">جديد</span>
              ) : (
                <span className="text-[10px] font-black text-primary uppercase tracking-tight">تحديث جديد</span>
              )}
            </div>
          </div>

          <div className="w-8 h-8 rounded-full border border-white/5 bg-white/5 flex items-center justify-center text-white/30 group-hover:bg-primary group-hover:text-[#212121] group-hover:border-primary transition-all duration-300">
            <ChevronLeft size={16} />
          </div>
        </Link>
      ))}
    </div>
  );
}
