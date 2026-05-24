import React from 'react';
import { Github, Twitter, MessageCircle } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <>
    <footer className="mt-32 border-t border-white/5 bg-[#151515] px-8 py-20 pb-12 text-right transition-colors">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-16">
        <div className="col-span-1 md:col-span-1">
          <div className="flex items-center gap-3 mb-8 justify-end">
             <span className="text-xl font-black text-white tracking-tight uppercase">كوم روايات</span>
          </div>
          <p className="text-sm text-white/60 dark:text-white/80 leading-relaxed max-w-xs font-medium mr-auto">
            الوجهة الأولى لمحبي الروايات الخفيفة. تجربة قراءة نظيفة وسريعة وغامرة.
          </p>
        </div>

        <div>
          <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.2em] text-white/80">استكشف</h4>
          <ul className="space-y-4 text-xs font-bold text-slate-600 dark:text-slate-400">
            <li><a href="#" className="hover:text-primary transition-colors">المكتبة</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">أحدث الإصدارات</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">الروايات الشائعة</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">المجموعات</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.2em] text-white/80">المجتمع</h4>
          <ul className="space-y-4 text-xs font-bold text-slate-600 dark:text-slate-400">
            <li><a href="/about" className="hover:text-primary transition-colors">من نحن</a></li>
            <li><a href="/privacy" className="hover:text-primary transition-colors">سياسة الخصوصية</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">مركز المساعدة</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.2em] text-white/80">تواصل معنا</h4>
          <div className="flex gap-4 justify-end">
            <a href="#" className="w-10 h-10 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-sm">
              <MessageCircle size={18} />
            </a>
            <a href="#" className="w-10 h-10 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-sm">
              <Twitter size={18} />
            </a>
            <a href="#" className="w-10 h-10 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-sm">
              <Github size={18} />
            </a>
          </div>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto mt-20 pt-8 border-t border-white/5 text-center text-[10px] font-black text-white/80 uppercase tracking-[0.3em]">
        <p>© {currentYear} كوم روايات. جميع الحقوق محفوظة.</p>
      </div>
    </footer>

    {/* Bottom Status Bar - Subtle Style */}
    <div className="h-10 bg-[#151515] text-white/80 px-8 flex items-center justify-center text-[10px] font-black uppercase tracking-[0.2em]">
      Kolnovel-{currentYear}
    </div>
    </>
  );
}
