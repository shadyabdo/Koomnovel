import React, { useEffect } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Bell, X, CheckCircle2, AlertCircle, BookOpen, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { useNotification } from '../context/NotificationContext';

export default function NotificationCenter() {
  const { notifications, removeNotification } = useNotification();

  useEffect(() => {
    async function checkUpdates() {
      const subs = JSON.parse(localStorage.getItem('novel_subscriptions') || '{}');
      const novelIds = Object.keys(subs);
      
      if (novelIds.length === 0) return;

      const updatedSubs = { ...subs };
      let hasChanges = false;

      for (const id of novelIds) {
        try {
          const q = query(collection(db, `novels/${id}/chapters`));
          const snap = await getDocs(q);
          const currentCount = snap.size;
          const lastCount = subs[id].chapterCount || 0;

          if (currentCount > lastCount) {
            updatedSubs[id].chapterCount = currentCount;
            hasChanges = true;
          }
        } catch (err) {
          console.error("Error checking updates for:", id, err);
        }
      }

      if (hasChanges) {
        localStorage.setItem('novel_subscriptions', JSON.stringify(updatedSubs));
      }
    }

    const lastCheck = localStorage.getItem('last_update_check');
    const now = Date.now();
    if (!lastCheck || now - parseInt(lastCheck) > 1000 * 60 * 30) {
      checkUpdates();
      localStorage.setItem('last_update_check', now.toString());
    }
  }, []);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'login':
        return <CheckCircle2 size={18} className="text-green-400" />;
      case 'new_chapters':
        return <BookOpen size={18} className="text-blue-400" />;
      case 'new_novel':
        return <Sparkles size={18} className="text-purple-400" />;
      case 'subscription':
        return <Bell size={18} className="text-primary" />;
      default:
        return <AlertCircle size={18} className="text-amber-400" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'login':
        return 'bg-green-500/10 border-green-500/20';
      case 'new_chapters':
        return 'bg-blue-500/10 border-blue-500/20';
      case 'new_novel':
        return 'bg-purple-500/10 border-purple-500/20';
      case 'subscription':
        return 'bg-primary/10 border-primary/20';
      default:
        return 'bg-[#2d2d2d] border-white/10';
    }
  };

  return (
    <div className="fixed top-24 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className={`pointer-events-auto border p-4 rounded-2xl shadow-2xl flex items-start gap-4 min-w-[320px] max-w-[420px] group ${getNotificationColor(n.type)}`}
          >
            <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center flex-shrink-0">
              {getNotificationIcon(n.type)}
            </div>
            
            <div className="flex-1 text-right">
              <h4 className="text-white font-black text-sm mb-1 leading-tight">{n.title}</h4>
              <p className="text-white/60 text-[11px] font-medium leading-relaxed">
                {n.message}
              </p>
              {n.novelId && (
                <Link 
                  to={`/novel/${n.novelId}`} 
                  onClick={() => removeNotification(n.id)}
                  className="mt-3 inline-block text-[9px] font-black uppercase text-primary hover:underline"
                >
                  اذهب للمشاهدة ←
                </Link>
              )}
            </div>

            <button 
              onClick={() => removeNotification(n.id)}
              className="p-1 hover:bg-white/10 rounded-lg text-white/20 hover:text-white transition-colors flex-shrink-0"
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
