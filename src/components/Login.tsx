import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Mail, AlertCircle, ArrowLeft, Eye, EyeOff, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { GoogleLogin } from '@react-oauth/google';
import { auth, signInWithGoogleToken } from '../lib/firebase';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function Login() {
  useDocumentTitle('تسجيل الدخول');
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/profile');
    } catch (err: any) {
      if (
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      } else {
        setError('حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة لاحقاً.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credentialResponse: any) => {
    setError('');
    setLoading(true);
    try {
      if (!credentialResponse.credential) {
        throw new Error('لم يتم استلام بيانات اعتماد جوجل');
      }
      await signInWithGoogleToken(credentialResponse.credential);
      navigate('/profile');
    } catch (err: any) {
      console.error('Google Login Error:', err);
      setError('حدث خطأ أثناء تسجيل الدخول بجوجل. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLoginError = () => {
    setError('فشل تسجيل الدخول بجوجل. يرجى المحاولة لاحقاً.');
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#212121] text-white" dir="rtl">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-140px] right-[-120px] h-[420px] w-[420px] rounded-full bg-white/8 blur-3xl" />
        <div className="absolute bottom-[-120px] left-[-120px] h-[360px] w-[360px] rounded-full bg-white/5 blur-3xl" />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[420px] rounded-[36px] border border-white/10 bg-white/5 p-10 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          <div className="absolute inset-x-0 top-0 h-2 rounded-t-[34px] bg-white/20" />
          <div className="relative">
            <div className="mb-10 text-center" dir="rtl">
              <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.35em] mb-3">كوم روايات</p>
              <h1 className="text-4xl font-black text-white">دخول إلى حسابك</h1>
              <p className="mt-3 text-sm text-white/50">
                سجّل دخولك لتتابع الروايات وتستمر في القراءة من حيث توقفت.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 flex items-center gap-3 rounded-3xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-red-300 text-sm"
              >
                <AlertCircle size={16} />
                {error}
              </motion.div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/30">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/30" />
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
                  <Lock size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-11 pl-11 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:bg-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full rounded-[22px] py-4 text-sm font-black uppercase tracking-[0.2em] transition ${
                  loading ? 'cursor-not-allowed bg-white/40 text-black' : 'bg-white text-black hover:scale-[1.01]'
                }`}
              >
                {loading ? 'جاري الدخول...' : 'دخول'}
              </button>

              <div className="flex items-center gap-3 text-[11px] uppercase text-white/40">
                <span className="h-px flex-1 bg-white/10" />
                أو
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleLogin}
                  onError={handleGoogleLoginError}
                  text="signin_with"
                  width="100%"
                />
              </div>
            </form>

            <p className="mt-8 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-white/30">
              ليس لديك حساب؟{' '}
              <Link to="/register" className="text-white hover:text-white/80 underline underline-offset-4">إنشاء حساب</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
