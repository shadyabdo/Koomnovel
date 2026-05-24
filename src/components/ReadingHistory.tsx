import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, BookOpen, ChevronLeft } from 'lucide-react';
import { motion } from 'motion/react';

interface HistoryItem {
  novelId: string;
  chapterId: string;
  novelTitle: string;
  chapterTitle: string;
  timestamp: number;
}

export default function ReadingHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('readingHistory');
    if (savedHistory) {
      const parsed = JSON.parse(savedHistory) as HistoryItem[];
      // Sort by timestamp desc and take top 4
      setHistory(parsed.sort((a, b) => b.timestamp - a.timestamp).slice(0, 4));
    }
  }, []);

  if (history.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" dir="rtl">
      {history.map((item, idx) => (
        <motion.div
          key={`${item.chapterId}-${idx}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.1 }}
        >
          <Link 
            to={`/novel/${item.novelId}/reader/${item.chapterId}`}
            className="group relative block p-5 bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-primary/20 rounded-2xl transition-all h-full overflow-hidden shadow-inner"
          >
            <div className="absolute -left-4 -top-4 w-10 h-10 bg-primary/5 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="flex flex-col gap-3 relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-primary uppercase tracking-tight">مواصلة القراءة</span>
                <span className="text-[9px] font-bold text-white/40 flex items-center gap-1.5">
                   <Clock size={10} />
                   {new Date(item.timestamp).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
                </span>
              </div>
              
              <div>
                <h4 className="text-xs font-black text-white/90 truncate uppercase tracking-tight group-hover:text-primary transition-colors leading-tight mb-1">
                  {item.novelTitle}
                </h4>
                <p className="text-[11px] font-bold text-white/50 line-clamp-1 italic">
                  {item.chapterTitle}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <div className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-primary group-hover:text-[#212121] transition-all transform group-hover:-translate-x-1">
                   <ChevronLeft size={14} />
                </div>
              </div>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
