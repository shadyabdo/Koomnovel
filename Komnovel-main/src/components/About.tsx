import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Globe, Sparkles } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function About() {
  useDocumentTitle('من نحن');

  return (
    <div className="min-h-screen bg-[#212121] text-white px-6 py-20" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-16">
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-[0_40px_100px_rgba(0,0,0,0.4)] backdrop-blur-xl"
        >
          <div className="mb-8">
            <span className="text-[10px] uppercase tracking-[0.35em] text-white/40">من نحن</span>
            <h1 className="mt-3 text-4xl md:text-5xl font-black text-white leading-tight">الروايات الخفيفة اليابانية في مكان واحد</h1>
            <p className="mt-5 max-w-2xl text-white/70 text-sm md:text-base leading-relaxed">
              "كوم روايات" هو موقع متخصص ومهتم بعالم الروايات الخفيفة اليابانية، يجمع لك أحدث الإصدارات وأكثر الأعمال شهرةً بأسلوب قراءة أنيق وسريع.
              نهدف لأن تكون وجهتك الأولى عندما تبحث عن رواية جديدة، أو عندما تريد متابعة ترجمة أحدث الفصول بسهولة وبجودة عالية.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <article className="rounded-3xl border border-white/10 bg-[#151515] p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <BookOpen size={22} />
              </div>
              <h2 className="text-xl font-black">مكتبة مُنسقة</h2>
              <p className="text-sm text-white/60 leading-relaxed">
                مجموعة مختارة من الروايات الخفيفة اليابانية، من الأنماط الأكشن والخيال إلى الكوميديا والرومانس.
              </p>
            </article>

            <article className="rounded-3xl border border-white/10 bg-[#151515] p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Globe size={22} />
              </div>
              <h2 className="text-xl font-black">تجربة عربية مع روح يابانية</h2>
              <p className="text-sm text-white/60 leading-relaxed">
                نقدم لك محتوى مصمم خصيصاً لعشاق الروايات الخفيفة اليابانية باللغة العربية، مع واجهة بسيطة وسهلة الاستخدام.
              </p>
            </article>

            <article className="rounded-3xl border border-white/10 bg-[#151515] p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Sparkles size={22} />
              </div>
              <h2 className="text-xl font-black">قراءة مباشرة</h2>
              <p className="text-sm text-white/60 leading-relaxed">
                تصفح الروايات واقرأ الفصول مباشرة عبر الموقع، بدون تعقيدات، لتبقى دائماً قريباً من القصة التي تحبها.
              </p>
            </article>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-[0_40px_100px_rgba(0,0,0,0.4)] backdrop-blur-xl"
        >
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-black text-white">رؤيتنا</h2>
              <p className="text-white/70 leading-relaxed text-sm md:text-base">
                نسعى إلى أن نقدم منصة عربية تضعك في قلب عالم الروايات الخفيفة اليابانية، مع تجربة قراءة اشتملية وسهلة، ودعم للأعمال التي تهم جمهورنا.
                نؤمن أن الرواية الجيدة تستحق أن تُعرض بجمالية وسهولة، لذلك صممنا "كوم روايات" لتجربة متكاملة لكل محبي هذا النمط.
              </p>
              <p className="text-white/70 leading-relaxed text-sm md:text-base">
                سواء كنت تبحث عن رواية جديدة، أو تتابع سلسلة مفضلة، ستجد هنا واجهة نظيفة وترشيحات ذكية تجذبك إلى قصص أكثر عمقاً وإثارة.
              </p>
            </div>
            <div className="rounded-[2rem] border border-white/10 bg-[#141414] p-8">
              <h3 className="text-lg font-black text-white mb-4">لماذا كوم روايات؟</h3>
              <ul className="space-y-4 text-sm text-white/70">
                <li>• واجهة عربية مريحة للقراءة.</li>
                <li>• محتوى مركز على الروايات الخفيفة اليابانية.</li>
                <li>• تحديثات دورية لأحدث الفصول.</li>
                <li>• تجربة متوافقة مع جميع الشاشات.</li>
              </ul>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
