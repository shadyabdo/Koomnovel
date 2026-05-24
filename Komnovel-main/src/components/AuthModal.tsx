import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, LogIn, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { GoogleLogin } from '@react-oauth/google';
import { auth, signInWithGoogleToken } from '../lib/firebase';
import { useNotification } from '../context/NotificationContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

export default function AuthModal({
  isOpen,
  onClose,
  title = 'تسجيل الدخول',
  message = 'سجل دخولك الآن للاستمرار في متابعة الروايات الخاصة بك',
}: AuthModalProps) {
  const { addNotification } = useNotification();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      addNotification({
        type: 'login',
        title: 'مرحباً بك! 👋',
        message: `تم تسجيل دخولك بنجاح كـ ${result.user.displayName || result.user.email}`,
      });
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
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
    setInfo('');
    setLoading(true);

    try {
      if (!credentialResponse.credential) {
        throw new Error('لم يتم استلام بيانات اعتماد جوجل');
      }
      const result = await signInWithGoogleToken(credentialResponse.credential);
      addNotification({
        type: 'login',
        title: 'مرحباً بك! 👋',
        message: `تم تسجيل دخولك عبر Google`,
      });
      onClose();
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

  const handleResetPassword = async () => {
    setError('');
    setInfo('');
    if (!email) {
      setError('يرجى إدخال البريد الإلكتروني لاستعادة كلمة المرور.');
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setInfo('تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.');
    } catch (err: any) {
      setError('حدث خطأ أثناء إرسال رابط إعادة التعيين. تأكد من البريد وحاول مرة أخرى.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100]"
          />

          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-[101] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#151515] border border-white/10 rounded-[36px] overflow-hidden pointer-events-auto shadow-2xl"
            >
              <div className="px-6 py-5 bg-[#0f0f0f] border-b border-white/10 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-white">{title}</h3>
                  <p className="text-[11px] text-white/40 mt-1">{message}</p>
                </div>
                <button
                  onClick={onClose}
                  className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/70 hover:bg-white/10 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/40">البريد الإلكتروني</label>
                    <div className="relative">
                      <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@mail.com"
                        className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-11 pl-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-primary focus:bg-white/10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-white/40">كلمة المرور</label>
                    <div className="relative">
                      <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[22px] border border-white/10 bg-white/5 py-4 pr-12 pl-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-primary focus:bg-white/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                      {error}
                    </div>
                  )}

                  {info && (
                    <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                      {info}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full rounded-[22px] py-4 text-sm font-black uppercase tracking-[0.18em] transition ${loading ? 'bg-white/30 text-black cursor-not-allowed' : 'bg-primary text-black hover:bg-white'}`}
                  >
                    {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={loading}
                  className="w-full rounded-[22px] py-4 text-sm font-black uppercase tracking-[0.18em] border border-white/10 bg-white/5 text-white hover:bg-white/10 transition-all"
                >
                  استعادة كلمة المرور
                </button>

                <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-white/40">
                  <span className="h-px flex-1 bg-white/10" /> أو <span className="h-px flex-1 bg-white/10" />
                </div>

                <div className="flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleLogin}
                    onError={handleGoogleLoginError}
                    text="signin_with"
                    width="100%"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
