import React, { useState, useEffect } from 'react';
import { collection, collectionGroup, query, orderBy, limit, getDocs, doc, getDoc } from 'firebase/firestore';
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

        // Get unique novel IDs
        const novelIds = Array.from(new Set(data.map(c => c.novelId)));
        
        // Fetch titles and covers for these novels
        const novelsData: Record<string, any> = {};
        await Promise.all(novelIds.map(async (id) => {
          if (!id) return;
          const nSnap = await getDoc(doc(db, 'novels', id as string));
          if (nSnap.exists()) {
            const d = nSnap.data();
            novelsData[id as string] = {
              title: d.name || d.title || 'رواية',
              coverImage: (d.coverImages && Array.isArray(d.coverImages)) ? d.coverImages[0] : d.coverImage
            };
          }
        }));

        const finalData = data.map(c => ({
          ...c,
          novelTitle: novelsData[c.novelId]?.title || 'رواية غير معروفة',
          novelCover: novelsData[c.novelId]?.coverImage
        }));

        // Sort in memory and unique by ID
        const uniqueData = Array.from(new Map(finalData.map(c => [c.id, c])).values());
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
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;
    return (now.getTime() - date.getTime()) < twentyFourHoursInMs;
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
          className="group relative flex items-center p-3 bg-white/[0.03] border border-white/5 rounded-[1.2rem] hover:border-primary/30 hover:bg-white/[0.06] transition-all duration-300 overflow-hidden"
          dir="rtl"
        >
          {/* Decorative background element */}
          <div className="absolute -left-4 -top-4 w-12 h-12 bg-primary/10 blur-2xl rounded-full group-hover:bg-primary/20 transition-colors duration-500" />
          
          {/* Novel Cover Image */}
          <div className="w-14 h-16 rounded-xl overflow-hidden border border-white/10 shrink-0 relative shadow-lg">
            <img src={chapter.novelCover} alt={chapter.novelTitle} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            <div className="absolute top-0 right-0 bg-black/70 text-white text-[9px] px-1.5 py-0.5 rounded-bl-lg font-black backdrop-blur-md border-b border-l border-white/10">
              #{chapter.chapterNumber || chapter.order || ''}
            </div>
          </div>
          
          <div className="flex-1 px-3 min-w-0 flex flex-col justify-center">
            <h4 className="font-bold text-white/90 group-hover:text-white transition-colors text-sm truncate leading-snug mb-1">
              {chapter.title || `فصل ${chapter.chapterNumber || chapter.order || ''}`}
            </h4>
            <div className="flex flex-wrap items-center gap-2 opacity-80">
              <span className="text-[9px] font-black text-primary bg-primary/10 px-1.5 py-0.5 rounded uppercase tracking-widest truncate max-w-[100px] border border-primary/20">
                {chapter.novelTitle}
              </span>
              
              <span className="text-[10px] font-medium flex items-center gap-1 text-white/70">
                <Clock size={10} className="text-primary/70" />
                {chapter.updatedAt.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
              </span>
              
              {isRecent(chapter.updatedAt) && (
                <span className="text-[9px] font-black text-emerald-400 uppercase tracking-tight animate-pulse border border-emerald-400/20 bg-emerald-400/10 px-1.5 py-0.5 rounded">جديد</span>
              )}
            </div>
          </div>

          <div className="w-8 h-8 shrink-0 rounded-full border border-white/5 bg-white/5 flex items-center justify-center text-white/30 group-hover:bg-primary group-hover:text-[#212121] group-hover:border-primary transition-all duration-300 z-10">
            <ChevronLeft size={16} />
          </div>
        </Link>
      ))}
    </div>
  );
}
