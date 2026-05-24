import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Home, Book, Archive, Info, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-80 bg-[#212121] border-l border-white/5 z-[101] p-8 flex flex-col"
          >
            <div className="flex justify-between items-center mb-12">
              <div className="text-right">
                <h2 className="text-xl font-black text-white uppercase tracking-tighter">القائمة</h2>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex flex-col gap-4 text-right">
              <SidebarLink to="/" icon={<Home size={20} />} label="الرئيسية" onClick={onClose} />
              <SidebarLink to="/genres" icon={<Book size={20} />} label="المكتبة" onClick={onClose} />
              <SidebarLink to="/archive" icon={<Archive size={20} />} label="الأرشيف" onClick={onClose} />
              <div className="h-px bg-white/5 my-4" />
              <SidebarLink to="/about" icon={<Info size={20} />} label="من نحن" onClick={onClose} />
              <SidebarLink to="/privacy" icon={<Info size={20} />} label="سياسة الخصوصية" onClick={onClose} />
              <SidebarLink to="/contact" icon={<Mail size={20} />} label="اتصل بنا" onClick={onClose} />
            </nav>

            <div className="mt-auto pt-8 border-t border-white/5 text-center">
              <p className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em]">
                كوم روايات &copy; 2026
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function SidebarLink({ to, icon, label, onClick }: { to: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link 
      to={to} 
      onClick={onClick}
      className="flex items-center justify-end gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all group"
    >
      <div className="text-white/60 group-hover:text-white transition-colors">
        {icon}
      </div>
      <span className="text-sm font-bold text-white/80 group-hover:text-white transition-colors">{label}</span>
    </Link>
  );
}
