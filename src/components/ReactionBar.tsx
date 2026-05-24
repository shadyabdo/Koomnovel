import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, increment, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare } from 'lucide-react';

const EMOJIS = [
  { key: 'fire',  emoji: '🔥', label: 'رهيب' },
  { key: 'heart', emoji: '❤️', label: 'أحببته' },
  { key: 'wow',   emoji: '😮', label: 'مذهل' },
  { key: 'laugh', emoji: '😂', label: 'مضحك' },
  { key: 'clap',  emoji: '👏', label: 'رائع' },
];

interface ReactionBarProps {
  pageId: string;             // e.g. window.location.pathname
  onOpenComments: () => void; // opens the comments bottom sheet
}

export default function ReactionBar({ pageId, onOpenComments }: ReactionBarProps) {
  const storageKey = `reaction_${pageId}`;

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [userReaction, setUserReaction] = useState<string | null>(
    () => localStorage.getItem(storageKey)
  );
  const [totalReactions, setTotalReactions] = useState(0);
  const [animating, setAnimating] = useState<string | null>(null);

  // Listen to reaction document in real-time
  useEffect(() => {
    if (!pageId) return;
    const ref = doc(db, 'reactions', encodeURIComponent(pageId));
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Record<string, number>;
        setCounts(data);
        const total = EMOJIS.reduce((sum, e) => sum + (data[e.key] || 0), 0);
        setTotalReactions(total);
      } else {
        setCounts({});
        setTotalReactions(0);
      }
    });
    return () => unsub();
  }, [pageId]);

  const handleReact = async (emojiKey: string) => {
    if (!pageId) return;
    const ref = doc(db, 'reactions', encodeURIComponent(pageId));

    // Trigger pop animation
    setAnimating(emojiKey);
    setTimeout(() => setAnimating(null), 400);

    try {
      if (userReaction === emojiKey) {
        // Toggle off — decrement
        await setDoc(ref, { [emojiKey]: increment(-1) }, { merge: true });
        setUserReaction(null);
        localStorage.removeItem(storageKey);
      } else {
        const updates: Record<string, any> = { [emojiKey]: increment(1) };
        // Remove previous reaction if any
        if (userReaction) {
          updates[userReaction] = increment(-1);
        }
        await setDoc(ref, updates, { merge: true });
        setUserReaction(emojiKey);
        localStorage.setItem(storageKey, emojiKey);
      }
    } catch (err) {
      console.error('Reaction error:', err);
    }
  };

  return (
    <div
      className="mt-12 py-8 border-t border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-6"
      dir="rtl"
    >
      {/* Left: stats */}
      <button
        onClick={onOpenComments}
        className="flex items-center gap-3 group text-right"
      >
        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center group-hover:bg-primary/10 group-hover:border-primary/20 transition-all">
          <MessageSquare size={17} className="text-white/30 group-hover:text-primary transition-colors" />
        </div>
        <div>
          <span className="text-[10px] font-black text-white/20 uppercase tracking-widest block leading-none mb-1">
            التعليقات / التفاعلات
          </span>
          <span className="text-lg font-black text-white/70 group-hover:text-white transition-colors leading-none">
            {totalReactions > 0 ? `${totalReactions} تفاعل` : 'كن أول من يتفاعل'}
          </span>
        </div>
      </button>

      {/* Right: emoji buttons */}
      <div className="flex items-center gap-2">
        {EMOJIS.map(({ key, emoji, label }) => {
          const count = counts[key] || 0;
          const isActive = userReaction === key;
          return (
            <motion.button
              key={key}
              onClick={() => handleReact(key)}
              title={label}
              animate={animating === key ? { scale: [1, 1.4, 0.9, 1.1, 1] } : {}}
              transition={{ duration: 0.4 }}
              className={`relative flex flex-col items-center gap-1 px-3 py-2 rounded-2xl border transition-all duration-300 min-w-[52px] ${
                isActive
                  ? 'bg-white/10 border-white/20 scale-110 shadow-lg shadow-white/5'
                  : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.06] hover:border-white/10 hover:scale-105'
              }`}
            >
              <span className="text-xl leading-none select-none">{emoji}</span>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={count}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className={`text-[10px] font-black leading-none ${
                    isActive ? 'text-white' : 'text-white/30'
                  }`}
                >
                  {count > 0 ? count : ''}
                </motion.span>
              </AnimatePresence>
              {isActive && (
                <motion.div
                  layoutId={`active-ring-${key}`}
                  className="absolute inset-0 rounded-2xl border-2 border-white/30 pointer-events-none"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
