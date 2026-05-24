import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Lock, Mail, UserPlus, AlertCircle, ArrowLeft, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db, signInWithGoogle } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function Register() {
  useDocumentTitle('إنشاء حساب جديد');
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await updateProfile(user, { displayName });

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: displayName,
        photoURL: null,
        bannerURL: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop',
        bio: 'مرحباً بك في ملفي الشخصي الجديد!',
        createdAt: new Date().toISOString()
      }, { merge: true });

      navigate('/profile');
    } catch (err: any) {
      console.error('Registration Error:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('هذا البريد الإلكتروني مستخدم بالفعل.');
      } else if (err.code === 'auth/weak-password') {
        setError('كلمة المرور ضعيفة جداً (6 أحرف على الأقل).');
      } else {
        setError('حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقاً.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError('');
    setLoading(true);

    try {
      await signInWithGoogle();
      navigate('/profile');
    } catch (err: any) {
      console.error('Google Register Error:', err);
      setError('حدث خطأ أثناء التسجيل بجوجل. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#212121] text-white" dir="rtl">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-160px] right-[-140px] h-[460px] w-[460px] rounded-full bg-white/8 blur-3xl" />
        <div className="absolute bottom-[-140px] left-[-100px] h-[380px] w-[380px] rounded-full bg-white/6 blur-3xl" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16 lg:px-16">
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[520px] rounded-[40px] border border-white/10 bg-white/5 p-8 shadow-[0_45px_140px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
        >
          <div className="absolute inset-x-0 top-0 h-2 rounded-t-[40px] bg-white/15" />
          <div className="relative z-10 space-y-10">
            <div className="space-y-4 text-center">
              <p className="text-[10px] uppercase tracking-[0.35em] text-white/40">كوم روايات</p>
              <h1 className="text-4xl font-black text-white">إنشاء حساب جديد</h1>
              <p className="mx-auto max-w-[360px] text-sm text-white/50">
                سجّل عبر بريدك أو استخدم Google لإنشاء حساب بسرعة، وابدأ المتابعة في دقائق.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                <div className="flex items-center gap-3">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              </motion.div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/30">الاسم المستعار</label>
                <div className="relative">
                  <User className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثال: القارئ الذكي"
                    className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-11 pl-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:bg-white/10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/30">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@mail.com"
                    className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-11 pl-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:bg-white/10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/30">كلمة المرور</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-11 pl-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:bg-white/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full rounded-[22px] py-4 text-sm font-black uppercase tracking-[0.15em] transition ${
                  loading ? 'cursor-not-allowed bg-white/40 text-black' : 'bg-white text-black hover:scale-[1.01]'
                }`}
              >
                {loading ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
              </button>

              <div className="flex items-center gap-3 text-[11px] uppercase text-white/40">
                <span className="h-px flex-1 bg-white/10" />
                أو
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                onClick={handleGoogleRegister}
                disabled={loading}
                className="w-full rounded-[22px] border border-white/15 bg-white/10 py-4 text-sm font-black uppercase tracking-[0.15em] text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-3"
              >
                <LogIn size={18} />
                متابعة بجوجل
              </button>
            </form>

            <p className="mt-7 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-white/30">
              لديك حساب؟{' '}
              <Link to="/login" className="text-white hover:text-white/80 underline underline-offset-4">سجّل دخولك</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
