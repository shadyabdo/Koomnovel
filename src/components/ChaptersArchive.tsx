import React, { useState, useEffect } from 'react';
import { collectionGroup, query, orderBy, limit, getDocs, collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link, useParams } from 'react-router-dom';
import { Clock, BookOpen, ChevronLeft, ArrowRight, Star, Eye, Home } from 'lucide-react';
import { motion } from 'motion/react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function ChaptersArchive() {
  const { id: novelId } = useParams<{ id: string }>();
  const [chapters, setChapters] = useState<any[]>([]);
  const [novel, setNovel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useDocumentTitle(novel ? `فصول ${novel.title}` : 'أرشيف الفصول');

  useEffect(() => {
    async function fetchArchiveData() {
      setLoading(true);
      try {
        if (novelId) {
          // Fetch specific novel data
          const novelSnap = await getDoc(doc(db, 'novels', novelId));
          if (novelSnap.exists()) {
            const nData = novelSnap.data();
            setNovel({
              id: novelSnap.id,
              ...nData,
              title: nData.name || nData.title || 'رواية',
              coverImage: (nData.coverImages && Array.isArray(nData.coverImages)) ? nData.coverImages[0] : nData.coverImage
            });

            // Fetch chapters for this novel
            const chaptersRef = collection(db, `novels/${novelId}/chapters`);
            const q = query(chaptersRef, orderBy('chapterNumber', 'asc'));
            const snap = await getDocs(q);
            const chaptersData = snap.docs.map(doc => ({
              id: doc.id,
              novelId,
              ...doc.data(),
              updatedAt: (doc.data() as any).updatedAt?.toDate?.() || new Date((doc.data() as any).updatedAt) || new Date(),
            }));
            setChapters(chaptersData);
          }
        } else {
          // Global Archive
          let q = query(collectionGroup(db, 'chapters'), orderBy('updatedAt', 'desc'), limit(100));
          let snap;
          try {
            snap = await getDocs(q);
          } catch (indexError) {
            console.warn("CollectionGroup orderBy failed, falling back to unordered fetch", indexError);
            q = query(collectionGroup(db, 'chapters'), limit(100));
            snap = await getDocs(q);
          }

          const chaptersRaw = snap.docs.map(doc => {
            const d = doc.data() as any;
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
          const novelIds = Array.from(new Set(chaptersRaw.map(c => c.novelId)));
          
          // Fetch titles and covers for these novels
          const novelsData: Record<string, any> = {};
          await Promise.all(novelIds.map(async (id) => {
            const nSnap = await getDoc(doc(db, 'novels', id));
            if (nSnap.exists()) {
              const d = nSnap.data();
              novelsData[id] = {
                title: d.name || d.title || 'رواية',
                coverImage: (d.coverImages && Array.isArray(d.coverImages)) ? d.coverImages[0] : d.coverImage
              };
            }
          }));

          const data = chaptersRaw.map(c => ({
            ...c,
            novelTitle: novelsData[c.novelId]?.title || 'رواية غير معروفة',
            novelCover: novelsData[c.novelId]?.coverImage
          }));

          const uniqueData = Array.from(new Map(data.map(c => [c.id, c])).values());
          uniqueData.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
          setChapters(uniqueData);
        }
      } catch (err) {
        console.error("Archive fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchArchiveData();
  }, [novelId]);

  const filteredChapters = chapters.filter(c => 
    (c.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    `فصل ${c.chapterNumber || c.order || ''}`.includes(searchQuery) ||
    (c.novelTitle || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group chapters by novel
  const groupedChapters = filteredChapters.reduce((acc: any, chapter) => {
    const key = chapter.novelId;
    if (!acc[key]) {
      acc[key] = {
        novelId: key,
        novelTitle: chapter.novelTitle || novel?.title,
        novelCover: chapter.novelCover || novel?.coverImage,
        chapters: []
      };
    }
    acc[key].chapters.push(chapter);
    return acc;
  }, {});

  const groupedArray = Object.values(groupedChapters);
  // Sort global groups by most recent chapter in that group
  if (!novelId) {
    groupedArray.sort((a: any, b: any) => {
        const aMax = Math.max(...a.chapters.map((c: any) => c.updatedAt.getTime()));
        const bMax = Math.max(...b.chapters.map((c: any) => c.updatedAt.getTime()));
        return bMax - aMax;
    });
  }

  const isRecent = (date: Date) => {
    const now = new Date();
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;
    return (now.getTime() - date.getTime()) < twentyFourHoursInMs;
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      {/* Novel Header if novelId provided */}
      {novel && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 bg-white/[0.03] border border-white/5 rounded-[2.5rem] p-8 flex flex-col md:flex-row gap-8 items-center md:items-start text-right"
          dir="rtl"
        >
          <Link to={`/novel/${novel.id}`} className="w-32 md:w-40 aspect-[3/4.5] rounded-2xl overflow-hidden shadow-2xl border border-white/10 shrink-0 group">
            <img src={novel.coverImage} alt={novel.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
          </Link>
          <div className="flex-grow">
            <div className="flex items-center gap-2 mb-4 justify-center md:justify-start">
               <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-primary/20">أرشيف الرواية</span>
               <div className="h-1 w-1 rounded-full bg-white/20" />
               <span className="text-white/40 text-[10px] font-black uppercase tracking-widest">{chapters.length} فصل</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter mb-4">{novel.title}</h1>
            <div className="flex flex-wrap items-center gap-6 justify-center md:justify-start opacity-60">
              <div className="flex items-center gap-1.5">
                <Star size={14} className="text-amber-400 fill-current" />
                <span className="text-xs font-bold text-white">{novel.rating || '0.0'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Eye size={14} className="text-primary" />
                <span className="text-xs font-bold text-white">{novel.views || '0'}</span>
              </div>
            </div>
            <Link to={`/novel/${novel.id}`} className="inline-flex items-center gap-2 mt-6 text-primary hover:text-white transition-colors">
               <span className="text-[10px] font-black uppercase tracking-widest">العودة لصفحة الرواية</span>
               <Home size={14} />
            </Link>
          </div>
        </motion.div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-16 border-b border-white/5 pb-12">
        <div className="text-right flex-grow">
          <h1 className="text-4xl font-black text-white tracking-tighter uppercase mb-4">
             {novel ? 'فصول الرواية' : 'أرشيف الفصول'}
          </h1>
          <p className="text-white/60 dark:text-white/80 text-sm font-medium italic">
            {novel ? `استكشف جميع فصول ${novel.title} مرتبة من البداية.` : 'استكشف أحدث الإضافات والتحديثات لجميع السلاسل.'}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <input 
            type="text" 
            placeholder="ابحث عن اسم الفصل..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-6 text-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all text-white shadow-sm text-right"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-32 flex flex-col items-center gap-4">
           <div className="w-12 h-12 border-4 border-white/10 border-t-primary rounded-full animate-spin" />
           <span className="text-xs font-black text-white/80 uppercase tracking-widest">جاري تحميل الأرشيف</span>
        </div>
      ) : groupedArray.length > 0 ? (
        <div className="flex flex-col gap-12">
           {groupedArray.map((group: any) => (
             <div key={group.novelId} className="flex flex-col gap-6" dir="rtl">
               {/* Novel Header in List */}
               {!novelId && (
                 <Link 
                   to={`/novel/${group.novelId}`}
                   className="flex items-center gap-4 group p-4 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.05] transition-all"
                 >
                   <div className="w-12 h-16 rounded-xl overflow-hidden border border-white/10 shadow-lg shrink-0">
                     <img src={group.novelCover} alt={group.novelTitle} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                   </div>
                   <div className="text-right">
                     <h2 className="text-xl font-black text-white group-hover:text-primary transition-colors">{group.novelTitle}</h2>
                     <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{group.chapters.length} فصل متوفر</span>
                   </div>
                 </Link>
               )}

               <div className="grid grid-cols-1 gap-4">
                 {group.chapters.slice(0, 10).map((chapter: any, idx: number) => (
                   <Link
                     key={`${chapter.id}-${idx}`}
                     to={`/novel/${chapter.novelId}/reader/${chapter.id}`}
                     className="group relative flex items-center p-4 bg-white/[0.03] border border-white/5 rounded-[1.5rem] hover:border-primary/30 hover:bg-white/[0.06] transition-all duration-500 overflow-hidden"
                   >
                     {/* Novel Cover Image */}
                     <div className="w-16 h-20 md:w-20 md:h-24 rounded-xl overflow-hidden border border-white/10 shrink-0 relative shadow-lg">
                       <img src={group.novelCover || chapter.novelCover || novel?.coverImage} alt={group.novelTitle || novel?.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                       <div className="absolute top-0 right-0 bg-black/70 text-white text-[10px] md:text-xs px-2 py-1 rounded-bl-xl font-black backdrop-blur-md border-b border-l border-white/10">
                         #{chapter.chapterNumber || chapter.order || ''}
                       </div>
                     </div>
                     
                     <div className="flex-1 px-4 md:px-6 min-w-0">
                       <h3 className="font-bold text-white/90 group-hover:text-white transition-colors text-base md:text-lg tracking-tight leading-tight truncate mb-2">
                         {chapter.title || `فصل ${chapter.chapterNumber || chapter.order || ''}`}
                       </h3>
                       <div className="flex flex-wrap items-center gap-3 opacity-80">
                         {/* Volume or Novel Name */}
                         {chapter.volume ? (
                           <span className="text-[10px] font-black text-white/60 bg-white/10 px-2 py-0.5 rounded uppercase tracking-widest border border-white/5">
                             مجلد {chapter.volume}
                           </span>
                         ) : (!novelId) ? (
                           <span className="text-[10px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded uppercase tracking-widest truncate max-w-[120px] border border-primary/20">
                             {group.novelTitle || chapter.novelTitle}
                           </span>
                         ) : null}

                         <span className="text-xs font-medium text-white/50 flex items-center gap-1.5">
                           <Clock size={12} className="text-primary/70" />
                           {chapter.updatedAt.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' })}
                         </span>
                         
                         {isRecent(chapter.updatedAt) && (
                           <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest animate-pulse border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 rounded">جديد</span>
                         )}
                       </div>
                     </div>

                     <div className="flex items-center gap-3 pl-2 shrink-0">
                        <span className="hidden sm:inline text-[10px] font-black text-white/30 group-hover:text-primary transition-colors uppercase tracking-[0.2em]">اقرأ</span>
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/5 flex items-center justify-center text-white/20 group-hover:bg-primary group-hover:text-[#212121] group-hover:border-primary transition-all duration-500 transform group-hover:-translate-x-1">
                           <ChevronLeft size={18} />
                        </div>
                     </div>
                   </Link>
                 ))}
                 
                 {group.chapters.length > 10 && (
                   <Link
                     to={`/novel/${group.novelId}`}
                     className="flex items-center justify-center gap-3 py-6 bg-white/[0.02] border border-white/5 rounded-2xl text-[11px] font-black text-white/40 hover:text-white hover:bg-white/5 hover:border-primary/20 transition-all uppercase tracking-[0.3em] group/more"
                   >
                     <span>عرض المزيد من فصول {group.novelTitle || novel?.title}</span>
                     <ChevronLeft size={16} className="group-hover/more:-translate-x-2 transition-transform" />
                   </Link>
                 )}
               </div>
             </div>
           ))}
        </div>
      ) : (
        <div className="text-center py-32 bg-white/5 rounded-[3rem] border border-white/5">
          <BookOpen size={64} className="mx-auto mb-6 text-white/20" />
          <p className="font-black text-white/80 uppercase tracking-widest text-sm">لم يتم العثور على فصول تطابق بحثك.</p>
          <button onClick={() => setSearchQuery('')} className="bg-white text-black px-8 py-3 rounded-xl text-[10px] mt-8 font-black uppercase tracking-widest hover:bg-slate-200 transition-colors shadow-lg shadow-white/5">إعادة ضبط البحث</button>
        </div>
      )}
    </div>
  );
}
