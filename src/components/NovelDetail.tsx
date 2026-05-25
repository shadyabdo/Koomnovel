import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, getDocs, updateDoc, increment } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Novel, Chapter } from '../types';
import { Star, Eye, Calendar, Book, Layers, ChevronLeft, Share2, User, Bell, BellOff, BookOpen, Clock, ArrowRight, Tag, MessageSquare, AlertTriangle, X, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { handleFirestoreError, OperationType } from '../lib/firebase-utils';
import { useAuth } from '../hooks/useAuth';
import AuthModal from './AuthModal';
import Comments from './Comments';

export default function NovelDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [novel, setNovel] = useState<Novel | null>(null);
  useDocumentTitle(novel?.title || 'رواية');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [expandedVolumes, setExpandedVolumes] = useState<Record<string, boolean>>({});
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showEcchiWarning, setShowEcchiWarning] = useState(true);
  const [showCopyToast, setShowCopyToast] = useState(false);

  const isEcchiNovel = (n: any) => {
    if (!n) return false;
    const tags = [
      ...(n.genres || []),
      ...((n as any).categories || []),
      ...((n as any).tags || [])
    ]
      .filter(Boolean)
      .map((tag: string) => tag.toString().toLowerCase());

    return tags.some(tag => [
      'إيتشي', 'ecchi', 'هنتاي', 'hentai', 'بالغين', 'adult', '18+', 'r18'
    ].some(keyword => tag.includes(keyword)));
  };

  useEffect(() => {
    if (id) {
      const subs = JSON.parse(localStorage.getItem('novel_subscriptions') || '{}');
      setIsSubscribed(!!subs[id]);

      // Increment view count with session check
      const incrementViews = async () => {
        const sessionKey = `viewed_novel_${id}`;
        if (sessionStorage.getItem(sessionKey)) return;

        try {
          const docRef = doc(db, 'novels', id);
          await updateDoc(docRef, {
            views: increment(1)
          });
          sessionStorage.setItem(sessionKey, 'true');
        } catch (err) {
          console.warn("View increment failed:", err);
        }
      };
      incrementViews();
    }
  }, [id]);

  const toggleSubscription = () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!id || !novel) return;
    const subs = JSON.parse(localStorage.getItem('novel_subscriptions') || '{}');
    if (isSubscribed) {
      delete subs[id];
      setIsSubscribed(false);
    } else {
      subs[id] = {
        title: novel.title,
        chapterCount: chapters.length,
        lastChecked: new Date().toISOString()
      };
      setIsSubscribed(true);
    }
    localStorage.setItem('novel_subscriptions', JSON.stringify(subs));
  };

  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      setLoading(true);
      try {
        const novelDoc = await getDoc(doc(db, 'novels', id));
        if (novelDoc.exists()) {
          const novelData = { id: novelDoc.id, ...novelDoc.data() } as any;
          setNovel({
            ...novelData,
            title: novelData.name || novelData.title,
            coverImage: (novelData.coverImages && Array.isArray(novelData.coverImages)) ? novelData.coverImages[0] : (novelData.coverImage || novelData.image)
          } as Novel);
          
          const chaptersRef = collection(db, `novels/${id}/chapters`);
          const snap = await getDocs(chaptersRef);
          
          const chaptersData = snap.docs.map(doc => {
            const d = doc.data() as any;
            return { 
              id: doc.id, 
              ...d,
              chapterNumber: d.chapterNumber || d.order || d.chapter_number || 0,
              title: d.title || d.name || `فصل ${d.chapterNumber || d.order || ''}`
            } as Chapter;
          });
          
          chaptersData.sort((a, b) => a.chapterNumber - b.chapterNumber);
          setChapters(chaptersData);
        }
      } catch (err: any) {
        console.error("Fetch error:", err);
        handleFirestoreError(err, OperationType.GET, 'novels');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const volumeGroups = useMemo(() => {
    const groups: { title: string; chapters: Chapter[] }[] = [];
    let currentGroup: { title: string; chapters: Chapter[] } | null = null;

    chapters.forEach((chapter) => {
      const isVolumeStart = /صور المجلد|مجلد|Volume/i.test(chapter.title);
      
      if (isVolumeStart) {
        currentGroup = {
          title: chapter.title.replace(/صور\s+/gi, '').trim(),
          chapters: [chapter]
        };
        groups.push(currentGroup);
      } else {
        if (!currentGroup) {
          currentGroup = { title: 'قائمة الفصول', chapters: [] };
          groups.push(currentGroup);
        }
        currentGroup.chapters.push(chapter);
      }
    });
    return groups;
  }, [chapters]);

  useEffect(() => {
    if (volumeGroups.length > 0) {
      setExpandedVolumes(prev => ({
        [volumeGroups[0].title]: true,
        ...prev
      }));
    }
  }, [volumeGroups]);

  const toggleVolume = (title: string) => {
    setExpandedVolumes(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  const handleShare = async () => {
    if (!novel) return;
    const shareData = {
      title: novel.title,
      text: `شاهد رواية ${novel.title} على كوم روايات`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShowCopyToast(true);
        setTimeout(() => setShowCopyToast(false), 3000);
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  const getStatusInfo = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('ongoing') || s.includes('مستمر')) {
      return { label: 'مستمرة', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
    }
    if (s.includes('completed') || s.includes('مكتمل')) {
      return { label: 'مكتملة', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
    }
    if (s.includes('hiatus') || s.includes('متوقف') || s.includes('توقف')) {
      return { label: 'متوقفة مؤقتاً', color: 'bg-slate-500/10 text-slate-400 border-slate-500/20' };
    }
    if (s.includes('dropped') || s.includes('منقطع')) {
      return { label: 'منقطعة', color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' };
    }
    return { label: status || 'غير معروف', color: 'bg-white/5 text-white/50 border-white/10' };
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#212121]">
      <div className="w-16 h-16 border-4 border-white/10 border-t-primary rounded-full animate-spin" />
      <span className="text-xs font-black text-white/40 uppercase tracking-[0.3em]">جاري تحميل البيانات</span>
    </div>
  );

  if (!novel) return (
    <div className="min-h-screen flex items-center justify-center text-white/80 bg-[#212121] font-black">
      الرواية غير موجودة
    </div>
  );

  const coverImages = (novel as any).coverImages || [novel.coverImage];

  return (
    <div className="min-h-screen bg-[#212121] text-white selection:bg-primary selection:text-black overflow-x-hidden" dir="rtl">
      {/* ECCHI BANNER */}
      <AnimatePresence>
        {isEcchiNovel(novel) && showEcchiWarning && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full bg-red-500/10 border-b border-red-500/20 text-red-100 py-3 px-6 flex items-center justify-center gap-3 text-sm z-50 relative"
          >
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <span className="font-bold">تنبيه: هذه الرواية تحتوي على محتوى للكبار قد يشمل إيحاءات أو مشاهد منحرفة. تابع القراءة بحذر.</span>
            <button 
              onClick={() => setShowEcchiWarning(false)}
              className="mr-auto text-red-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. HERO SECTION: Cinematic Split Layout */}
      <section className="relative w-full pt-20 md:pt-32 pb-12 md:pb-24 overflow-hidden border-b border-white/5">
        {/* Ambient Background Aura */}
        <div className="absolute inset-0 z-0">
          <motion.img 
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 0.15, scale: 1 }}
            transition={{ duration: 1.5 }}
            src={novel.coverImage} 
            className="w-full h-full object-cover blur-[120px] transform-gpu" 
            alt=""
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#212121]/50 via-[#212121]/80 to-[#212121]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-stretch">
            {/* Right: Premium Cover Display */}
            <motion.div 
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-4 flex flex-col items-center lg:items-start"
            >
              <div className="relative w-full max-w-[320px] aspect-[3/4.5] rounded-[2.5rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.7)] border border-white/10 group">
                <img src={novel.coverImage} alt={novel.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                <div className="absolute top-6 left-6">
                  <span className={`px-4 py-1.5 rounded-full text-[9px] font-black border uppercase tracking-widest backdrop-blur-xl ${getStatusInfo(novel.status || '').color}`}>
                    {getStatusInfo(novel.status || '').label}
                  </span>
                </div>
              </div>

              {/* Chapter Count */}
              <div className="mt-8 text-center space-y-2">
                <div className="text-4xl font-black text-primary">{chapters.length}</div>
                <div className="text-white/60 font-bold">الفصول</div>
              </div>
            </motion.div>

            {/* Left: Content & Story */}
            <div className="lg:col-span-8 flex flex-col justify-center space-y-8 md:space-y-12">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Title */}
                <h1 className="text-[32px] md:text-[42px] lg:text-[50px] leading-[36px] md:leading-[46px] lg:leading-[55px] font-black tracking-tighter text-white text-center lg:text-right drop-shadow-2xl">
                  {novel.title}
                </h1>

                {/* Author & Core Stats */}
                <div className="flex flex-wrap items-center gap-6 md:gap-12 justify-center lg:justify-start text-white/40">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-primary">
                      <User size={18} />
                    </div>
                    <span className="text-xs font-black uppercase tracking-[0.2em]">{novel.author || 'مؤلف مجهول'}</span>
                  </div>
                  <div className="h-4 w-px bg-white/10 hidden md:block" />
                  <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest">
                    <div className="flex items-center gap-2">
                       <Star size={16} className="text-amber-400 fill-amber-400" />
                       <span className="text-white text-base">{novel.rating || '0.0'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <Eye size={16} />
                       <span>{novel.views || '0'}</span>
                    </div>
                  </div>
                </div>

                {/* Genre Tags */}
                <div className="flex flex-wrap items-center gap-3 justify-center lg:justify-start py-4">
                  {(novel.genres || (novel as any).categories || [])?.map((tag: string, i: number) => {
                    const colors = [
                      'bg-gray-600 hover:bg-gray-700',
                      'bg-purple-600 hover:bg-purple-700',
                      'bg-red-600 hover:bg-red-700',
                      'bg-pink-600 hover:bg-pink-700',
                      'bg-green-600 hover:bg-green-700',
                      'bg-blue-600 hover:bg-blue-700',
                      'bg-yellow-600 hover:bg-yellow-700',
                      'bg-indigo-600 hover:bg-indigo-700',
                    ];
                    return (
                      <span 
                        key={i} 
                        className={`px-4 py-2 rounded-lg font-bold text-white text-sm ${colors[i % colors.length]} transition-all cursor-pointer shadow-lg hover:shadow-xl`}
                      >
                        {tag}
                      </span>
                    );
                  })}
                </div>

                {/* Story Description */}
                <div className="relative pt-8 border-t border-white/5 group">
                  <div className="absolute top-0 right-0 w-20 h-px bg-primary/40 group-hover:w-full transition-all duration-700" />
                  <p className="text-white/60 leading-[2] md:leading-[2.2] text-lg md:text-xl font-medium whitespace-pre-wrap text-justify">
                    {novel.description || 'لا يوجد وصف متاح لهذه الرواية حالياً.'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-4 justify-center lg:justify-start pt-6">
                  <button 
                    onClick={toggleSubscription}
                    className={`px-6 py-3 flex items-center justify-center gap-3 font-bold text-sm rounded-lg border transition-all ${
                      isSubscribed 
                      ? 'bg-primary text-black border-primary' 
                      : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                    }`}
                  >
                    {isSubscribed ? <BellOff size={18} /> : <Bell size={18} />}
                    {isSubscribed ? 'متابع' : 'متابعة'}
                  </button>
                  <button 
                    className="px-6 py-3 flex items-center justify-center gap-3 bg-white/10 border border-white/20 text-white font-bold text-sm rounded-lg hover:bg-white/20 transition-all"
                  >
                    <User size={18} />
                    المساهمون
                  </button>
                  <button 
                    onClick={handleShare}
                    className="px-6 py-3 flex items-center justify-center gap-3 bg-white/10 border border-white/20 text-white font-bold text-sm rounded-lg hover:bg-white/20 transition-all"
                  >
                    <Share2 size={18} />
                    مشاركة
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CONTENT SECTION: Clean Chapters List */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24">
          
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-16">
            <div className="flex items-end justify-between border-b border-white/10 pb-8">
              <div className="space-y-2">
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter uppercase">الفصول المتاحة</h2>
                <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">استكشف أجزاء ومجلدات القصة</p>
              </div>
              <Link 
                to={`/novel/${novel.id}/archive`}
                className="text-[10px] font-black text-white/40 hover:text-primary transition-all uppercase tracking-[0.3em] pb-1"
              >
                الأرشيف الكامل
              </Link>
            </div>

            <div className="space-y-6">
              {volumeGroups.map((group, idx) => (
                <div key={idx} className="space-y-4 bg-white/[0.01] border border-white/5 rounded-[2.5rem] overflow-hidden">
                  <button 
                    onClick={() => toggleVolume(group.title)}
                    className="w-full flex items-center justify-between p-8 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-6">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                        <Layers size={20} />
                      </div>
                      <div className="text-right">
                        <h3 className="text-xl font-black tracking-tight">{group.title}</h3>
                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em]">{group.chapters.length} فصل</p>
                      </div>
                    </div>
                    <motion.div
                      animate={{ rotate: expandedVolumes[group.title] ? 0 : 180 }}
                      className="text-white/20"
                    >
                      <ChevronLeft size={20} className="-rotate-90" />
                    </motion.div>
                  </button>

                  <AnimatePresence>
                    {expandedVolumes[group.title] && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-8 pt-0 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {group.chapters.map((chapter) => (
                            <Link 
                              key={chapter.id}
                              to={`/novel/${novel.id}/reader/${chapter.id}`}
                              className="group flex items-center justify-between p-6 bg-white/[0.02] border border-white/5 rounded-[2rem] hover:bg-white/[0.05] hover:border-primary/20 transition-all"
                            >
                              <div className="flex items-center gap-4">
                                <span className="w-10 h-10 rounded-full border border-white/5 flex items-center justify-center text-[10px] font-black text-white/20 group-hover:text-primary group-hover:border-primary/40 transition-all">
                                  {chapter.chapterNumber}
                                </span>
                                <span className="font-bold text-white/80 group-hover:text-white transition-colors">{chapter.title}</span>
                              </div>
                              <ChevronLeft size={16} className="text-white/20 group-hover:text-primary group-hover:-translate-x-1 transition-all" />
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            {/* Comments Section */}
            {novel && (
              <div className="mt-16">
                <div className="flex justify-center mb-8">
                  <button
                    onClick={() => setShowComments(!showComments)}
                    className="px-10 py-5 bg-white/5 border border-white/10 hover:border-primary/30 hover:bg-white/10 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-3"
                  >
                    <MessageSquare size={16} className="text-primary" />
                    <span>{showComments ? 'إخفاء التعليقات' : 'إضافة تعليق / عرض التعليقات'}</span>
                  </button>
                </div>

                <AnimatePresence>
                  {showComments && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -20 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <Comments />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Sticky Info Sidebar */}
          <div className="lg:col-span-4 space-y-10 lg:sticky lg:top-32">
            <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10 space-y-10 shadow-2xl">
              <div className="space-y-8">
                 <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] text-center">تفاصيل النشر</h4>
                 <div className="space-y-8">
                    <div className="flex justify-between items-center text-sm mb-2">
                      <span className="text-white/30 font-bold">الحالة</span>
                      <span className="font-black text-primary uppercase">{novel.status || 'مستمر'}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm mb-2">
                      <span className="text-white/30 font-bold">آخر تحديث</span>
                      <span className="font-black text-white/80">{novel.updatedAt ? new Date(novel.updatedAt).toLocaleDateString('ar-EG') : '-'}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-white/30 font-bold">إجمالي الفصول</span>
                      <span className="font-black text-white/80">{chapters.length}</span>
                    </div>
                 </div>
              </div>

              {coverImages.length > 1 && (
                <div className="space-y-6 pt-10 border-t border-white/5">
                  <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] text-center">أغلفة إضافية</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {coverImages.slice(1, 5).map((img: string, i: number) => (
                      <motion.div 
                        key={i}
                        whileHover={{ scale: 1.05 }}
                        className="aspect-[3/4.5] rounded-2xl overflow-hidden cursor-zoom-in border border-white/5"
                        onClick={() => setSelectedImage(img)}
                      >
                        <img src={img} className="w-full h-full object-cover" alt="" />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </section>

      {/* Lightbox / Auth Modal remains same logic */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-8 cursor-zoom-out"
          >
            <img src={selectedImage} className="max-w-full max-h-full rounded-3xl object-contain shadow-2xl" alt="" />
          </motion.div>
        )}
      </AnimatePresence>

      <AuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message="سجل دخولك الآن لمتابعة رواياتك المفضلة وتلقي إشعارات بأحدث الفصول"
      />

      {/* Copy Toast Notification */}
      <AnimatePresence>
        {showCopyToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-3 bg-white/10 backdrop-blur-xl border border-white/20 px-6 py-4 rounded-full shadow-2xl"
          >
            <CheckCircle size={20} className="text-emerald-400" />
            <span className="text-white font-black text-sm tracking-widest">تم نسخ الرابط بنجاح!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
