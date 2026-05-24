import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Menu, User as UserIcon, X, LogOut, Layout, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../context/NotificationContext';
import Sidebar from './Sidebar';
import SearchOverlay from './SearchOverlay';
import AuthModal from './AuthModal';
import { auth } from '../lib/firebase';

export default function Header() {
  const { user } = useAuth();
  const { unreadCount } = useNotification();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleLogout = () => {
    auth.signOut();
    setIsUserMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-white/5 px-4 md:px-6 h-18 flex items-center justify-between transition-colors">
        {/* Right Side: Menu Toggle (First in DOM = Right in RTL) */}
        <div className="flex items-center justify-start gap-3 md:gap-6 flex-1">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-all border border-white/5 text-white"
          >
            <Menu size={22} />
          </button>

          <div className="hidden lg:block"></div>
        </div>

        {/* Center: Logo */}
        <div className="flex items-center justify-center flex-1">
          <Link to="/" className="flex items-center group">
            <span className="text-xl md:text-2xl font-black text-white transition-transform group-hover:scale-110 tracking-tight whitespace-nowrap">
              كوم روايات
            </span>
          </Link>
        </div>

        {/* Left Side: Search & User (Last in DOM = Left in RTL) */}
        <div className="flex items-center justify-end gap-2 md:gap-4 flex-1">
          <button 
            onClick={() => setIsSearchOpen(true)}
            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all group border border-white/5 shrink-0"
          >
            <Search size={18} className="text-white/80 group-hover:text-white" />
          </button>

          <button 
            onClick={() => {
              if (!user) {
                setShowAuthModal(true);
              }
            }}
            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all group border border-white/5 shrink-0 relative"
          >
            <Bell size={18} className="text-white/80 group-hover:text-white" />
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-black text-white"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </button>

          {!user ? (
            <button
              onClick={() => setShowAuthModal(true)}
              className="hidden md:inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 text-xs font-black uppercase tracking-[0.2em] text-black hover:bg-white transition-all"
            >
              تسجيل الدخول
            </button>
          ) : (
            <div className="relative shrink-0">
              <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all group border border-white/5 overflow-hidden"
              >
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon size={18} className="text-white/80 group-hover:text-white" />
                )}
              </button>

              <AnimatePresence>
                {isUserMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute top-full left-0 mt-3 w-56 bg-[#212121] border border-white/10 rounded-3xl shadow-2xl overflow-hidden py-3 z-50 text-right backdrop-blur-xl shadow-black/80"
                  >
                    <>
                      <div className="px-5 py-4 border-b border-white/5 mb-2 bg-white/[0.02]">
                        <p className="text-xs font-black text-white truncate">{user.displayName || 'مستخدم كوم روايات'}</p>
                        <p className="text-[9px] font-bold text-white/40 truncate">{user.email}</p>
                      </div>
                      <Link 
                        to="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center justify-between w-full px-5 py-3 text-xs font-black text-white/60 hover:bg-white/5 hover:text-primary transition-all text-right"
                      >
                        <Layout size={14} className="text-white/20" />
                        الملف الشخصي
                      </Link>
                      <button 
                        onClick={handleLogout}
                        className="flex items-center justify-between w-full px-5 py-3 text-xs font-black text-red-500/60 hover:bg-red-500/10 hover:text-red-500 transition-all text-right"
                      >
                        <LogOut size={14} className="opacity-40" />
                        تسجيل الخروج
                      </button>
                    </>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </header>

      {/* Global Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      
      {/* Search Overlay */}
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Dropdown Backdrop */}
      {isUserMenuOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsUserMenuOpen(false)}
        />
      )}

      <AuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message="قم بتسجيل الدخول لمشاهدة إشعاراتك ومتابعة آخر تحديثات الروايات"
      />
    </>
  );
}
