import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Flame, AlertTriangle, X } from 'lucide-react';
import { motion } from 'motion/react';
import { Novel } from '../types';

interface NovelCardProps {
  novel: Novel;
  key?: string | number;
}

export default function NovelCard({ novel }: NovelCardProps) {
  const getImageUrl = (n: any) => {
    if (n.coverImages && Array.isArray(n.coverImages) && n.coverImages.length > 0) {
      return n.coverImages[0];
    }
    return n.coverImage || n.image || n.img || n.thumbnail || n.imageUrl || n.img_url || n.imgUrl || n.pic || n.poster || n.cover || n.main_image || n.image_url || n.image_path || n.thumb || 'https://images.unsplash.com/photo-1543004218-ee141104d5f4?w=400&auto=format&fit=crop';
  };

  const getStatusInfo = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('ongoing') || s.includes('مستمر')) return { label: 'مستمر', color: 'bg-amber-500/90 text-white border-amber-500/20' };
    if (s.includes('completed') || s.includes('مكتمل')) return { label: 'مكتمل', color: 'bg-emerald-500/90 text-white border-emerald-500/20' };
    if (s.includes('hiatus') || s.includes('متوقف') || s.includes('توقف')) return { label: 'متوقف', color: 'bg-slate-500/90 text-white border-slate-500/20' };
    if (s.includes('dropped') || s.includes('منقطع')) return { label: 'منقطع', color: 'bg-rose-500/90 text-white border-rose-500/20' };
    return { label: status || 'رواية', color: 'bg-black/60 text-white/70 border-white/5' };
  };

  const getTitle = (n: any) => {
    return n.name || n.title || n.arabicTitle || n.title_ar || n.title_en || 'بدون عنوان';
  };

  const isRecent = () => {
    const date = novel.createdAt || (novel as any).created_at || (novel as any).updatedAt;
    if (!date) return false;
    
    let d: Date;
    if (typeof (date as any).toDate === 'function') {
      d = (date as any).toDate();
    } else {
      d = new Date(date as any);
    }
    
    if (isNaN(d.getTime())) return false;
    
    const now = new Date();
    const fortyEightHoursInMs = 48 * 60 * 60 * 1000;
    return (now.getTime() - d.getTime()) < fortyEightHoursInMs;
  };

  const normalizeRating = () => {
    const rawRating = Number(novel.rating || (novel as any).score || 0) || 0;
    return rawRating > 5 ? Math.min(5, rawRating / 2) : Math.min(5, rawRating);
  };

  const isEcchiNovel = (n: any) => {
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

  const [showEcchiWarning, setShowEcchiWarning] = useState(true);

  const renderRatingStars = (
    size = 10,
    activeClass = 'text-amber-400 fill-current',
    inactiveClass = 'text-white/20'
  ) => {
    const value = Math.round(normalizeRating());
    return Array.from({ length: 5 }, (_, idx) => (
      <Star
        key={idx}
        size={size}
        className={idx < value ? activeClass : inactiveClass}
      />
    ));
  };

  return (
    <div className="group relative flex flex-col cursor-pointer rounded-[8px] overflow-hidden bg-white/[0.02] transition-all border border-white/5 shadow-xl hover:shadow-primary/5 hover:border-primary/20 duration-500">
      <Link to={`/novel/${novel.id}`} className="flex flex-col h-full relative">
        <div className="aspect-[2/3.2] relative overflow-hidden bg-[#212121]">
          {/* New Badge */}
          {isRecent() && (
            <div className="absolute top-3 left-3 z-30">
              <span className="bg-red-500 text-black text-[10px] font-black px-2.5 py-1 rounded-lg shadow-[0_8px_16px_rgba(239,68,68,0.4)] flex items-center gap-1.5 border border-white/10 uppercase tracking-tighter">
                <Flame size={12} className="fill-current" />
                جديد
              </span>
            </div>
          )}

          {/* Shining Light Animation */}
          <div className="absolute inset-0 z-20 pointer-events-none">
            <motion.div 
              initial={{ x: '100%', y: '-100%', skewX: -25 }}
              whileHover={{ x: '-100%', y: '100%' }}
              transition={{ 
                duration: 0.7, 
                ease: "circInOut",
              }}
              className="absolute inset-x-[-50%] inset-y-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-[250%] h-full"
            />
          </div>

          <img 
            src={getImageUrl(novel)} 
            alt={`غلاف رواية ${getTitle(novel)} مترجمة`}
            className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110 group-hover:blur-[2px] scale-100"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1543004218-ee141104d5f4?w=400&auto=format&fit=crop';
            }}
          />
          
          {/* Status Badge */}
          <div className="absolute top-3 right-3 z-30">
            <span className={`text-[9px] px-2.5 py-1 rounded-lg font-black uppercase tracking-tight shadow-2xl backdrop-blur-md border border-white/10 ${getStatusInfo(novel.status || '').color}`}>
              {getStatusInfo(novel.status || '').label}
            </span>
          </div>

          {/* Bottom Gradient Overlay (Static) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-[10]" />
          
          {/* Title and Rating (Always visible partially) */}
          <div className="absolute bottom-0 left-0 right-0 p-4 z-20 text-right opacity-100 transition-all duration-500 group-hover:opacity-0 translate-y-0 group-hover:translate-y-4" dir="rtl">
             <h3 className="text-white font-black text-sm drop-shadow-md truncate mb-1">
               {getTitle(novel)}
             </h3>
             <div className="flex items-center gap-1.5 justify-start flex-row-reverse">
                {renderRatingStars()}
                <span className="text-[10px] font-black text-white/90">{normalizeRating().toFixed(1)}</span>
             </div>
          </div>
        </div>
        
        {/* Info Section - Full Card Overlay on hover */}
        <div className="absolute inset-0 p-6 transition-all duration-700 z-40 flex flex-col justify-end bg-gradient-to-t from-black via-black/90 to-transparent opacity-0 group-hover:opacity-100 backdrop-blur-sm text-right scale-105 group-hover:scale-100" dir="rtl">
          <div className="flex items-center justify-between mb-4 flex-row-reverse gap-2">
             <div className="flex items-center gap-1.5 bg-primary text-black px-3 py-2 rounded-2xl shadow-lg">
                <div className="flex items-center gap-[2px]">
                  {renderRatingStars(12, 'text-black fill-current', 'text-black/30')}
                </div>
                <span className="text-xs font-black tracking-tight leading-none">
                  {normalizeRating().toFixed(1)}
                </span>
             </div>
             <div className="text-[9px] font-black text-white/60 uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-lg border border-white/5">
                {(novel as any).views || '0'} VIEWS
             </div>
          </div>
          
          <h3 className="text-lg font-black text-white leading-tight mb-2 tracking-tight line-clamp-2">
            {getTitle(novel)}
          </h3>
          
          <div className="flex items-center justify-start gap-2 mb-4 flex-row-reverse opacity-60">
             <span className="text-[10px] font-bold text-white uppercase tracking-widest truncate">
                {novel.author || 'Writer'}
             </span>
          </div>

          <div className="h-px w-10 bg-primary/50 mb-4 ml-auto" />
          
          <p className="text-[10px] font-medium text-white/60 leading-relaxed line-clamp-4 italic">
            {novel.description || (novel as any).synopsis || 'لا يوجد مقتطف متاح لهذه الرواية حالياً...'}
          </p>

          <div className="mt-6">
             <span className="text-[9px] font-black text-primary px-3 py-1 rounded-full border border-primary/20 uppercase tracking-[0.2em] bg-primary/5">عرض التفاصيل</span>
          </div>

          {isEcchiNovel(novel) && showEcchiWarning && (
            <div className="absolute bottom-4 left-4 right-4 z-50 rounded-[8px] border border-red-500/20 bg-red-500/10 p-3 text-right text-xs text-red-100 shadow-xl flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="mt-0.5 text-red-300" />
                <div className="leading-tight">
                  هذه الرواية تحتوي على محتوى للكبار قد يشمل إيحاءات أو مشاهد منحرفة. تابع القراءة بحذر.
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setShowEcchiWarning(false);
                }}
                className="text-red-100/80 hover:text-white"
                aria-label="إخفاء تحذير الإيتشي"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
