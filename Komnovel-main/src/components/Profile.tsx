import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../lib/firebase';
import { doc, getDoc, updateDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { User as UserType, ReadingProgress, Novel } from '../types';
import { Camera, Edit2, Bookmark, Clock, BookOpen, Save, X, LogOut, ChevronLeft, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NovelCard from './NovelCard';
import { useNavigate } from 'react-router-dom';
import { auth } from '../lib/firebase';

export default function Profile() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  useDocumentTitle('الملف الشخصي - Novella');

  const [profile, setProfile] = useState<UserType | null>(null);
  const [readingHistory, setReadingHistory] = useState<(ReadingProgress & { novel: Novel })[]>([]);
  const [favorites, setFavorites] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');

  // Form State
  const [formData, setFormData] = useState({
    displayName: '',
    bio: '',
    photoURL: '',
    bannerURL: ''
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/');
      return;
    }

    async function fetchProfileData() {
      setLoading(true);
      try {
        // Fetch user doc
        const userDoc = await getDoc(doc(db, 'users', user!.uid));
        if (userDoc.exists()) {
          const data = userDoc.data() as UserType;
          setProfile(data);
          setFormData({
            displayName: data.displayName || '',
            bio: data.bio || '',
            photoURL: data.photoURL || '',
            bannerURL: data.bannerURL || ''
          });
        } else {
          // Initialize user doc if it doesn't exist
          const newData: UserType = {
            uid: user!.uid,
            email: user!.email,
            displayName: user!.displayName,
            photoURL: user!.photoURL,
            bannerURL: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop',
            bio: 'مرحباً بك في ملفي الشخصي!'
          };
          setProfile(newData);
          setFormData({
            displayName: newData.displayName || '',
            bio: newData.bio || '',
            photoURL: newData.photoURL || '',
            bannerURL: newData.bannerURL || ''
          });
        }

        // Fetch Reading History
        const historySnap = await getDocs(
          query(collection(db, `users/${user!.uid}/reading_history`), orderBy('updatedAt', 'desc'), limit(12))
        );
        
        const historyData = await Promise.all(historySnap.docs.map(async (d) => {
          const progress = d.data() as ReadingProgress;
          const novelSnap = await getDoc(doc(db, 'novels', progress.novelId));
          return {
            ...progress,
            novel: { id: novelSnap.id, ...(novelSnap.data() as any), title: novelSnap.data()?.name || novelSnap.data()?.title } as Novel
          };
        }));
        setReadingHistory(historyData);

        // Fetch Favorites
        const favSnap = await getDocs(collection(db, `users/${user!.uid}/favorites`));
        const favData = await Promise.all(favSnap.docs.map(async (d) => {
          const novelSnap = await getDoc(doc(db, 'novels', d.id));
          return { id: novelSnap.id, ...(novelSnap.data() as any), title: novelSnap.data()?.name || novelSnap.data()?.title } as Novel;
        }));
        setFavorites(favData);

      } catch (err) {
        console.error("Profile Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchProfileData();
  }, [user, authLoading, navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      await updateDoc(doc(db, 'users', user.uid), formData);
      setProfile(prev => prev ? { ...prev, ...formData } : null);
      setIsEditing(false);
    } catch (err) {
      console.error("Update Error:", err);
      alert("حدث خطأ أثناء تحديث الملف الشخصي");
    }
  };

  const handleLogout = () => {
    auth.signOut();
    navigate('/');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-white/5 border-t-primary rounded-full animate-spin" />
        <span className="text-xs font-black text-white/40 uppercase tracking-[0.3em] animate-pulse">Syncing Profile...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-white pb-20" dir="rtl">
      {/* Banner Section */}
      <div className="relative h-[30vh] md:h-[40vh] w-full group overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent z-10" />
        <img 
          src={profile?.bannerURL || formData.bannerURL} 
          alt="Profile Banner" 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute top-8 right-8 z-20 flex gap-3">
            <button 
                onClick={() => setIsEditing(true)}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-md px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all border border-white/10"
            >
                <Edit2 size={14} />
                تعديل الملف
            </button>
            <button 
                onClick={handleLogout}
                className="bg-red-500/10 hover:bg-red-500/20 backdrop-blur-md px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all border border-red-500/20 text-red-500"
            >
                <LogOut size={14} />
                خروج
            </button>
        </div>
      </div>

      {/* Profile Header Info */}
      <div className="max-w-7xl mx-auto px-6 -mt-24 relative z-20">
        <div className="flex flex-col md:flex-row items-end gap-8 pb-10 border-b border-white/5">
          <div className="relative group shrink-0">
             <div className="w-40 h-40 rounded-[2.5rem] border-4 border-background overflow-hidden bg-white/5 shadow-2xl">
               <img 
                 src={profile?.photoURL || 'https://via.placeholder.com/150'} 
                 alt="Avatar" 
                 className="w-full h-full object-cover"
               />
             </div>
             {isEditing && (
               <div className="absolute inset-0 bg-black/40 rounded-[2.5rem] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                 <Camera size={24} className="text-white" />
               </div>
             )}
          </div>

          <div className="flex-1 pb-4 text-right">
             <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase mb-2">
               {profile?.displayName || 'مستخدم نوفلا'}
             </h1>
             <p className="text-white/40 text-sm font-bold mb-4">{profile?.email}</p>
             <p className="text-white/60 text-sm md:text-base max-w-2xl leading-relaxed">
               {profile?.bio || 'لا يوجد وصف متاح.'}
             </p>
          </div>

          <div className="grid grid-cols-3 gap-6 shrink-0 md:mb-4">
             <div className="text-center p-4 bg-white/[0.03] border border-white/5 rounded-3xl min-w-[100px]">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-1">الروايات</p>
                <p className="text-2xl font-black text-white">{readingHistory.length}</p>
             </div>
             <div className="text-center p-4 bg-white/[0.03] border border-white/5 rounded-3xl min-w-[100px]">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-1">الفصول</p>
                <p className="text-2xl font-black text-white">
                  {readingHistory.reduce((acc, curr) => acc + curr.totalChaptersRead, 0)}
                </p>
             </div>
             <div className="text-center p-4 bg-white/[0.03] border border-white/5 rounded-3xl min-w-[100px]">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-1">المفضلة</p>
                <p className="text-2xl font-black text-white">{favorites.length}</p>
             </div>
          </div>
        </div>

        {/* Action Tabs */}
        <div className="mt-12">
            <div className="flex items-center gap-8 mb-12 border-b border-white/5">
                <button 
                  onClick={() => setActiveTab('history')}
                  className={`pb-4 text-xs font-black uppercase tracking-[0.3em] transition-all relative ${
                    activeTab === 'history' ? 'text-white' : 'text-white/20 hover:text-white/40'
                  }`}
                >
                    سجل القراءة
                    {activeTab === 'history' && (
                        <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
                    )}
                </button>
                <button 
                  onClick={() => setActiveTab('favorites')}
                  className={`pb-4 text-xs font-black uppercase tracking-[0.3em] transition-all relative ${
                    activeTab === 'favorites' ? 'text-white' : 'text-white/20 hover:text-white/40'
                  }`}
                >
                    المفضلة
                    {activeTab === 'favorites' && (
                        <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
                    )}
                </button>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'history' ? (
                    <motion.div 
                        key="history"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                    >
                        {readingHistory.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {readingHistory.map((item) => (
                                    <div 
                                      key={item.novelId}
                                      className="group relative bg-white/[0.03] border border-white/5 rounded-3xl p-4 flex gap-5 hover:bg-white/[0.06] hover:border-primary/20 transition-all overflow-hidden shadow-xl"
                                    >
                                        <div className="absolute -left-6 -top-6 w-16 h-16 bg-primary/5 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                        
                                        <div className="w-24 h-32 rounded-2xl overflow-hidden shrink-0 shadow-2xl border border-white/10 relative z-10">
                                            <img src={item.novel.coverImage} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" alt="" />
                                        </div>
                                        <div className="flex-1 flex flex-col justify-between py-1 text-right relative z-10">
                                            <div>
                                                <h3 className="text-white font-black text-sm line-clamp-1 mb-1 group-hover:text-primary transition-colors tracking-tight">
                                                    {item.novel.title}
                                                </h3>
                                                <div className="flex items-center gap-2 justify-end mb-3">
                                                   <span className="text-white/30 text-[9px] font-black uppercase tracking-widest">آخر فصل:</span>
                                                   <span className="text-primary text-[10px] font-black italic">#{item.lastChapterNumber}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-2">
                                                <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-[0.2em] text-white/30">
                                                    <span>{Math.min(100, Math.round((item.totalChaptersRead / 100) * 100))}% مقروء</span>
                                                    <span>{item.totalChaptersRead} فصول</span>
                                                </div>
                                                <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden border border-white/5">
                                                    <motion.div 
                                                      initial={{ width: 0 }}
                                                      animate={{ width: '40%' }} // Simplified for now as we don't have total chapter count here easily
                                                      className="bg-primary h-full shadow-[0_0_8px_rgba(var(--primary),0.5)]" 
                                                    />
                                                </div>
                                            </div>
                                            
                                            <button 
                                              onClick={() => navigate(`/novel/${item.novelId}/reader/${item.lastChapterId}`)}
                                              className="mt-3 w-full bg-white/5 hover:bg-primary hover:text-black py-2 rounded-xl text-white/60 font-black text-[9px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all border border-white/5 hover:border-primary shadow-sm"
                                            >
                                                مواصلة القراءة
                                                <ChevronLeft size={12} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-32 text-center bg-white/[0.01] border-2 border-dashed border-white/5 rounded-[3rem]">
                                <Clock size={48} className="mx-auto text-white/5 mb-6" />
                                <p className="text-white/20 font-bold">لا يوجد سجل قراءة متاح حالياً.</p>
                            </div>
                        )}
                    </motion.div>
                ) : (
                    <motion.div 
                        key="favorites"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                    >
                        {favorites.length > 0 ? (
                            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
                                {favorites.map(novel => (
                                    <NovelCard key={novel.id} novel={novel} />
                                ))}
                            </div>
                        ) : (
                            <div className="py-32 text-center bg-white/[0.01] border-2 border-dashed border-white/5 rounded-[3rem]">
                                <Star size={48} className="mx-auto text-white/5 mb-6" />
                                <p className="text-white/20 font-bold">لم تقم بإضافة أي رواية للمفضلة بعد.</p>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setIsEditing(false)}
               className="absolute inset-0 bg-black/80 backdrop-blur-xl"
             />
             <motion.div 
               initial={{ scale: 0.9, opacity: 0, y: 20 }}
               animate={{ scale: 1, opacity: 1, y: 0 }}
               exit={{ scale: 0.9, opacity: 0, y: 20 }}
               className="relative w-full max-w-2xl bg-[#222] border border-white/10 rounded-[3rem] shadow-2xl overflow-hidden shadow-black/50"
             >
                <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between">
                   <button onClick={() => setIsEditing(false)} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 transition-colors">
                     <X size={18} />
                   </button>
                   <h2 className="text-2xl font-black uppercase tracking-widest">تعديل الحساب</h2>
                </div>

                <form onSubmit={handleUpdateProfile} className="p-10 space-y-8">
                   <div className="space-y-4">
                      <label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">الاسم المستعار</label>
                      <input 
                        type="text" 
                        value={formData.displayName}
                        onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 font-bold focus:outline-none focus:border-primary transition-all"
                        placeholder="أدخل اسمك..."
                      />
                   </div>

                   <div className="space-y-4">
                      <label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">عن نفسي (Bio)</label>
                      <textarea 
                        value={formData.bio}
                        onChange={(e) => setFormData({...formData, bio: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 font-bold focus:outline-none focus:border-primary transition-all h-32"
                        placeholder="أخبرنا عنك..."
                      />
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">رابط الأفاتار (Photo URL)</label>
                        <input 
                          type="text" 
                          value={formData.photoURL}
                          onChange={(e) => setFormData({...formData, photoURL: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-xs font-bold focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">رابط البانر (Banner URL)</label>
                        <input 
                          type="text" 
                          value={formData.bannerURL}
                          onChange={(e) => setFormData({...formData, bannerURL: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-xs font-bold focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                   </div>

                   <div className="flex gap-4 pt-4">
                      <button 
                        type="submit"
                        className="flex-1 bg-white text-black font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl shadow-white/5 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <Save size={18} />
                        حفظ التغييرات
                      </button>
                   </div>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
