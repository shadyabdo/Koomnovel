import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Chapter, Novel, ReadingProgress } from '../types';
import { ChevronRight, ChevronLeft, Settings, List, Home, X, AlertTriangle, BookOpen, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { setDoc, serverTimestamp } from 'firebase/firestore';
import Comments from './Comments';
import ReactionBar from './ReactionBar';

import { handleFirestoreError, OperationType } from '../lib/firebase-utils';

export default function ChapterReader() {
  const { novelId, id } = useParams<{ novelId: string; id: string }>();
  const navigate = useNavigate();
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [novel, setNovel] = useState<Novel | null>(null);
  useDocumentTitle(`${chapter?.title || 'فصل'} - ${novel?.title || 'رواية'}`);
  const [nextChapter, setNextChapter] = useState<string | null>(null);
  const [prevChapter, setPrevChapter] = useState<string | null>(null);
  const [chaptersList, setChaptersList] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isChaptersSidebarOpen, setIsChaptersSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCommentsSidebarOpen, setIsCommentsSidebarOpen] = useState(false);
  const [showCopyNotice, setShowCopyNotice] = useState(false);
  
  const rawKeywords = novel?.keywords || novel?.tags || novel?.genres || novel?.categories || [];
  const chapterKeywords = Array.isArray(rawKeywords)
    ? rawKeywords
    : typeof rawKeywords === 'string'
      ? rawKeywords.split(',').map((item: string) => item.trim()).filter(Boolean)
      : [];

  const seoDescription = chapter?.content
    ? chapter.content.replace(/\s+/g, ' ').slice(0, 120)
    : novel?.description
      ? novel.description.slice(0, 120)
      : 'اقرأ هذا الفصل مترجماً بالكامل على كوم روايات.';

  const seoKeywords = novel
    ? [`رواية ${novel.title}`, chapter?.title ? `فصل ${chapter.title}` : `فصل ${chapter.chapterNumber}`, 'فصول مترجمة', 'روايات مترجمة', ...chapterKeywords]
      .filter(Boolean)
      .join(', ')
    : 'روايات مترجمة, فصول مترجمة, كوم روايات';

  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });
  
  // Reading settings
  const [fontSize, setFontSize] = useState(() => {
    const saved = localStorage.getItem('reader_font_size');
    return saved ? parseInt(saved) : 18;
  });
  const [fontFamily, setFontFamily] = useState(() => {
    return localStorage.getItem('reader_font_family') || 'Almarai';
  });
  const [lineHeight, setLineHeight] = useState(() => {
    return localStorage.getItem('reader_line_height') || '2.2';
  });
  const [fontWeight, setFontWeight] = useState(() => {
    return localStorage.getItem('reader_font_weight') || '400';
  });

  // Save settings when they change
  useEffect(() => {
    localStorage.setItem('reader_font_size', fontSize.toString());
    localStorage.setItem('reader_font_family', fontFamily);
    localStorage.setItem('reader_line_height', lineHeight);
    localStorage.setItem('reader_font_weight', fontWeight);
  }, [fontSize, fontFamily, lineHeight, fontWeight]);

  // Close sidebars on navigation
  useEffect(() => {
    setIsChaptersSidebarOpen(false);
    setIsSettingsOpen(false);
    setIsCommentsSidebarOpen(false);
  }, [id]);

  const arabicFonts = [
    { name: 'المراعي', value: 'Almarai' },
    { name: 'كايرو', value: 'Cairo' },
    { name: 'أميري', value: 'Amiri' },
    { name: 'تجول', value: 'Tajawal' },
    { name: 'شانغا', value: 'Changa' }
  ];

  useEffect(() => {
    async function fetchChapter() {
      if (!id || !novelId) return;
      setLoading(true);
      const novelPath = 'novels';
      const chapterSubPath = `novels/${novelId}/chapters`;
      try {
        // Strictly use sub-collection path
        const snap = await getDoc(doc(db, `novels/${novelId}/chapters`, id));

        if (snap.exists()) {
          const charData = { id: snap.id, ...snap.data() } as any;
          setChapter({
            ...charData,
            chapterNumber: charData.chapterNumber || charData.order || 0
          } as Chapter);
          
          const novelSnap = await getDoc(doc(db, novelPath, novelId));
          if (novelSnap.exists()) {
            const nData = novelSnap.data();
            setNovel({ id: novelSnap.id, ...nData, title: nData.name || nData.title } as Novel);
          }

          // Fetch sibling chapters strictly from sub-collection
          const subCollectionChaptersQ = query(collection(db, `novels/${novelId}/chapters`));
          const subSnap = await getDocs(subCollectionChaptersQ);
          
          const allChapters = subSnap.docs.map(doc => {
            const d = doc.data() as any;
            return { 
              id: doc.id, 
              ...d,
              chapterNumber: d.chapterNumber || d.order || 0
            } as Chapter;
          });
          
          allChapters.sort((a, b) => a.chapterNumber - b.chapterNumber);
          setChaptersList(allChapters);
          
          // Find next and prev manually
          const currentNum = charData.chapterNumber || charData.order || 0;
          const prev = allChapters.find(c => c.chapterNumber === currentNum - 1);
          const next = allChapters.find(c => c.chapterNumber === currentNum + 1);
          
          setPrevChapter(prev ? prev.id : null);
          setNextChapter(next ? next.id : null);

          // Save to Local Reading History
          const historyItem = {
            novelId,
            chapterId: id,
            novelTitle: novelSnap.exists() ? (novelSnap.data().name || novelSnap.data().title) : 'رواية',
            chapterTitle: charData.title || `فصل ${charData.chapterNumber}`,
            timestamp: Date.now()
          };
          
          const rawHistory = localStorage.getItem('readingHistory');
          let history = rawHistory ? JSON.parse(rawHistory) : [];
          history = history.filter((h: any) => h.chapterId !== id);
          history.unshift(historyItem);
          localStorage.setItem('readingHistory', JSON.stringify(history.slice(0, 20)));

          // Cloud Sync (Firestore)
          const user = auth.currentUser;
          if (user) {
            const progressRef = doc(db, `users/${user.uid}/reading_history`, novelId);
            const progressSnap = await getDoc(progressRef);
            
            let totalRead = 1;
            if (progressSnap.exists()) {
              const currentData = progressSnap.data() as ReadingProgress;
              // Only increment if we haven't tracked this chapter or if it's forward progress
              // For simplicity, we just track the unique count of chapters read globally per novel
              // or just increment. Let's do a simple upsert of last chapter.
              totalRead = (currentData.totalChaptersRead || 0) + 1;
            }

            await setDoc(progressRef, {
              novelId,
              lastChapterId: id,
              lastChapterNumber: charData.chapterNumber,
              totalChaptersRead: totalRead,
              updatedAt: serverTimestamp()
            }, { merge: true });
          }
        }
      } catch (err: any) {
        console.error("Reader Error:", err);
        handleFirestoreError(err, OperationType.GET, 'chapters');
      } finally {
        setLoading(false);
      }
    }
    fetchChapter();
  }, [id, novelId]);

  // Restore scroll position
  useEffect(() => {
    if (!loading && chapter && id) {
      const savedPos = localStorage.getItem(`scroll_pos_${id}`);
      if (savedPos) {
        // Use a small delay to ensure rendering is complete
        const timer = setTimeout(() => {
          window.scrollTo({
            top: parseInt(savedPos),
            behavior: 'instant' as ScrollBehavior // Use instant for initial load to avoid jumping
          });
        }, 300);
        return () => clearTimeout(timer);
      } else {
        window.scrollTo(0, 0);
      }
    }
  }, [loading, id]);

  // Save scroll position
  useEffect(() => {
    if (loading || !id) return;

    let timeoutId: any;
    const handleScroll = () => {
      // Debounce saving scroll position
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const position = window.scrollY;
        // Don't save if it's too close to top to avoid overwriting on initial loads
        if (position > 100) {
          localStorage.setItem(`scroll_pos_${id}`, position.toString());
        }
      }, 500);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timeoutId);
    };
  }, [id, loading]);

  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      setShowCopyNotice(true);
      setTimeout(() => setShowCopyNotice(false), 3000);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setShowCopyNotice(true);
      setTimeout(() => setShowCopyNotice(false), 3000);
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-white/80">جاري التحميل...</div>;
  if (!chapter || !novel) return <div className="min-h-screen flex items-center justify-center text-white/80">الفصل غير موجود</div>;

  const renderContent = () => {
    if (!chapter.content) return null;
    
    // Split content into parts by [url] logic
    const imgRegex = /\[(https?:\/\/[^\]]+)\]/g;
    const parts = chapter.content.split(imgRegex);
    
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <div key={index} className="my-8 flex justify-center">
             <img 
               src={part} 
               alt={`صورة فصل ${chapter.title || chapter.chapterNumber} من رواية ${novel.title}`}
               className="max-w-[70%] h-auto rounded-lg shadow-2xl border border-white/10 cursor-pointer transition-transform hover:scale-[1.02]"
               referrerPolicy="no-referrer"
               onClick={() => setSelectedImage(part)}
             />
          </div>
        );
      }
      return (
        <div key={index} className="whitespace-pre-wrap mb-6">
          {part.split('\n').map((line, i) => (
            line.trim() && <p key={i} className="mb-6">{line}</p>
          ))}
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen transition-colors duration-300 bg-background text-white/80">
      <Helmet>
        <title>{`فصل ${chapter.title || chapter.chapterNumber} - ${novel.title} | كوم روايات`}</title>
        <meta name="description" content={`اقرأ الفصل ${chapter.title || chapter.chapterNumber} من رواية ${novel.title} مترجماً بالكامل على كوم روايات. ${seoDescription}`} />
        <meta name="keywords" content={seoKeywords} />
        <meta property="og:title" content={`فصل ${chapter.title || chapter.chapterNumber} - ${novel.title}`} />
        <meta property="og:description" content={`تابع فصل ${chapter.title || chapter.chapterNumber} من ${novel.title} مترجماً على كوم روايات.`} />
        <meta property="og:image" content={novel.coverImage || ''} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="article" />
      </Helmet>
      {/* Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-1 bg-primary origin-right z-[60]"
      />
      
      {/* Reader Navbar */}
      <div className="sticky top-0 z-50 bg-background/90 border-white/10 backdrop-blur-md border-b h-14 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/novel/${novel.id}`} className="p-2 rounded-full transition-colors hover:bg-white/10">
            <ChevronRight size={20} />
          </Link>
          <div className="hidden sm:block">
            <h2 className="text-xs font-bold truncate max-w-[200px] text-primary">{novel.title}</h2>
            <p className="text-[10px] text-white/60">الفصل {chapter.chapterNumber}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button 
            onClick={() => setIsCommentsSidebarOpen(true)}
            className="p-2 rounded-full transition-colors hover:bg-white/10"
            title="التعليقات"
          >
            <MessageSquare size={20} className="text-white/80" />
          </button>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full transition-colors hover:bg-white/10"
            title="الإعدادات"
          >
            <Settings size={20} className="text-white/80" />
          </button>
          
          <Link to="/" className="p-2 rounded-full transition-colors hover:bg-white/10">
            <Home size={20} className="text-white/80" />
          </Link>
          <button 
            onClick={() => setIsChaptersSidebarOpen(true)}
            className="p-2 rounded-full transition-colors hover:bg-white/10"
          >
            <List size={20} className="text-white/80" />
          </button>
        </div>
      </div>

      {/* Chapters Sidebar */}
      <AnimatePresence>
        {isChaptersSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsChaptersSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70]"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 h-full w-[85%] sm:w-80 bg-[#212121] border-r border-white/5 z-[80] flex flex-col shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <button 
                  onClick={() => setIsChaptersSidebarOpen(false)}
                  className="p-2 rounded-full hover:bg-white/5 text-white/60 transition-colors"
                >
                  <X size={20} />
                </button>
                <h3 className="text-sm font-black text-white/80 uppercase tracking-widest">قائمة الفصول</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="space-y-2">
                  {chaptersList.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setIsChaptersSidebarOpen(false);
                        navigate(`/novel/${novel.id}/reader/${c.id}`);
                      }}
                      className={`w-full relative flex items-center p-4 rounded-xl transition-all duration-300 group overflow-hidden border ${
                        c.id === id 
                        ? 'bg-primary/10 border-primary shadow-lg shadow-primary/5' 
                        : 'bg-white/[0.02] border-white/5 text-white/60 hover:bg-white/[0.05] hover:text-white hover:border-white/10'
                      }`}
                      dir="rtl"
                    >
                      <div className="flex-1 min-w-0 pr-4 text-right">
                        <span className={`text-[9px] uppercase font-black tracking-widest block mb-1 ${
                          c.id === id ? 'text-primary' : 'text-white/20 group-hover:text-white/40'
                        }`}>
                           CH #{c.chapterNumber.toString().padStart(2, '0')}
                        </span>
                        <span className={`text-sm truncate block font-bold ${
                          c.id === id ? 'text-white' : 'text-white/70'
                        }`}>{c.title}</span>
                      </div>
                      <div className={`w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg border transition-all duration-300 ${
                        c.id === id 
                        ? 'bg-primary text-black border-primary' 
                        : 'bg-white/5 text-white/20 border-white/5 group-hover:bg-white group-hover:text-black'
                      }`}>
                         <BookOpen size={16} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Comments Bottom Sheet */}
      <AnimatePresence>
        {isCommentsSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCommentsSidebarOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 z-[100] bg-[#1c1c1c] border-t border-white/5 rounded-t-[2rem] shadow-[0_-20px_60px_rgba(0,0,0,0.6)] flex flex-col"
              style={{ maxHeight: '80vh' }}
              dir="rtl"
            >
              {/* Drag Handle */}
              <div className="flex justify-center pt-3 pb-1 shrink-0">
                <div className="w-10 h-1 bg-white/10 rounded-full" />
              </div>

              {/* Header */}
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                <h3 className="text-sm font-black text-white/90 tracking-widest flex items-center gap-2">
                  <MessageSquare size={15} className="text-primary" />
                  التعليقات
                </h3>
                <button
                  onClick={() => setIsCommentsSidebarOpen(false)}
                  className="p-2 rounded-xl hover:bg-white/5 text-white/30 hover:text-white transition-colors border border-white/5"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Disqus Container */}
              <div className="flex-1 overflow-y-auto px-4 pb-8 custom-scrollbar">
                <Comments />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="bg-[#212121] shadow-2xl">
        <div className="max-w-4xl mx-auto px-6 py-16">
          <header className="mb-16 text-center">
            <span className="text-[10px] uppercase tracking-widest text-primary font-black mb-2 block">الفصل {chapter.chapterNumber}</span>
            <h1 className="text-4xl font-black mb-6 leading-tight text-white">{chapter.title}</h1>
            <div className="w-12 h-1 bg-primary mx-auto rounded-full" />
          </header>

          <article 
            className="markdown-body select-text text-white/90"
            style={{ 
              fontSize: `${fontSize}px`, 
              lineHeight: lineHeight,
              fontFamily: fontFamily,
              fontWeight: fontWeight
            }}
          >
            {renderContent()}
          </article>

          {/* Navigation Buttons */}
          <div className="mt-20 flex items-center justify-between py-10 border-t border-white/5">
            {prevChapter ? (
              <button 
                onClick={() => navigate(`/novel/${novel.id}/reader/${prevChapter}`)}
                className="flex items-center gap-2 border px-5 py-2.5 rounded-lg transition-all font-bold group bg-white/5 border-white/5 hover:bg-primary hover:text-black"
              >
                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                <span>السابق</span>
              </button>
            ) : <div />}

            {nextChapter ? (
              <button 
                onClick={() => navigate(`/novel/${novel.id}/reader/${nextChapter}`)}
                className="flex items-center gap-2 bg-primary text-black px-8 py-2.5 rounded-lg border border-primary/20 transition-all font-black group shadow-lg shadow-primary/20"
              >
                <span>التالي</span>
                <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
              </button>
            ) : (
              <Link 
                to={`/novel/${novel.id}`}
                className="border px-6 py-2.5 rounded-lg transition-all text-sm font-bold bg-white/5 border-white/5 hover:border-primary/40 hover:text-primary"
              >
                نهاية المحتوى - العودة للرواية
              </Link>
            )}
          </div>

        </div>
      </div>
      
      {/* Settings Bottom Sidebar */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 max-h-[65vh] bg-[#212121] border-t border-white/10 z-[100] rounded-t-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-2 bg-white/5 rounded-full text-white/60 hover:text-white transition-colors"
                >
                  <X size={16} />
                </button>
                <h3 className="text-sm font-black text-white uppercase tracking-widest">إعدادات القراءة</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Font Family */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">نوع الخط العربي</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {arabicFonts.map(f => (
                        <button
                          key={f.value}
                          onClick={() => setFontFamily(f.value)}
                          className={`p-3 rounded-xl border text-[11px] transition-all text-center ${
                            fontFamily === f.value 
                            ? 'bg-primary border-primary text-black font-bold shadow-lg shadow-primary/20' 
                            : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30'
                          }`}
                          style={{ fontFamily: f.value }}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font Size */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">حجم الخط ({fontSize}px)</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="range" 
                        min="14" 
                        max="36" 
                        value={fontSize} 
                        onChange={(e) => setFontSize(parseInt(e.target.value))}
                        className="flex-1 accent-primary bg-white/10 h-1 rounded-full outline-none"
                      />
                    </div>
                  </div>

                  {/* Line Height */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">تـباعد الأسطر ({lineHeight})</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="range" 
                        min="1.6" 
                        max="3.4" 
                        step="0.2"
                        value={lineHeight} 
                        onChange={(e) => setLineHeight(e.target.value)}
                        className="flex-1 accent-primary bg-white/10 h-1 rounded-full outline-none"
                      />
                    </div>
                  </div>

                  {/* Font Weight */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">حـجم (سمك) الخط</label>
                    <div className="grid grid-cols-4 gap-1.5">
                       {[300, 400, 500, 600, 700, 800, 900].map(w => (
                         <button
                           key={w}
                           onClick={() => setFontWeight(w.toString())}
                           className={`py-1.5 rounded-lg text-[10px] font-black transition-all ${
                             fontWeight === w.toString()
                             ? 'bg-primary text-black'
                             : 'bg-white/5 text-white/60 hover:bg-white/10'
                           }`}
                         >
                           {w}
                         </button>
                       ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-white/5 bg-background/50">
                 <button 
                   onClick={() => setIsSettingsOpen(false)}
                   className="w-full bg-primary text-black font-black uppercase tracking-widest py-3 rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.01] transition-transform text-sm"
                 >
                   تأكيد الإعدادات
                 </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm p-4 md:p-8"
            onClick={() => setSelectedImage(null)}
          >
            <motion.button
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50 shadow-lg"
              onClick={() => setSelectedImage(null)}
            >
              <X size={24} />
            </motion.button>
            
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              src={selectedImage}
              alt="Chapter illustration enlarged"
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl border border-white/10"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showCopyNotice && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 bg-red-500/90 backdrop-blur-md text-white px-6 py-4 rounded-2xl shadow-2xl border border-white/20 whitespace-nowrap"
          >
            <div className="bg-white/20 p-2 rounded-full">
              <AlertTriangle size={20} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-tight leading-none mb-1">تنبيه حماية المحتوى</span>
              <span className="text-[11px] font-bold text-white/80">عذراً، نـسخ المحتوى مـمنوع لحماية حقوق النشر</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
