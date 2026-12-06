import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { Factory, Wrench, ShieldCheck, HardHat, Info, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ApiError } from '../types';

const DEMO_ACCOUNTS = [
  {
    label: 'Operatör Olarak Gir',
    subtitle: 'Arıza kaydı açabilir',
    email: 'operator@maintflow.com',
    icon: HardHat,
    color: 'border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900',
  },
  {
    label: 'Teknisyen Olarak Gir',
    subtitle: 'Üzerine alır & onaya gönderir',
    email: 'teknisyen@maintflow.com',
    icon: Wrench,
    color: 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900',
  },
  {
    label: 'Yönetici Olarak Gir',
    subtitle: 'Onaylar, reddeder & makine ekler',
    email: 'mudur@maintflow.com',
    icon: ShieldCheck,
    color: 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(targetEmail, targetPassword);
      navigate('/', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiError>;
      setError(
        axiosErr.response?.data?.message ||
          'Sunucuya bağlanılamadı. Backend servisinin çalıştığından emin olun.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Üst Başlık */}
        <div className="bg-slate-800 px-6 py-6 text-white flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 rounded-xl">
            <Factory className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">MaintFlow</h1>
            <p className="text-xs text-slate-300">
              Fabrika Arıza, Bakım ve Onay Takip Sistemi
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Standart Giriş Formu */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                E-posta
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@maintflow.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Şifre
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Giriş Yap
            </button>
          </form>

          {/* Ayırıcı */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-500 font-medium">
                Tek Tıkla Demo Girişi
              </span>
            </div>
          </div>

          {/* 3 Demo Rol Butonu */}
          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => performLogin(acc.email, '123456')}
                  className={`w-full p-3 rounded-xl border text-left transition flex items-center gap-3 disabled:opacity-50 cursor-pointer ${acc.color}`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{acc.label}</div>
                    <div className="text-xs opacity-75">{acc.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Canlı Demo Bilgilendirme Notu */}
          <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
            <span>
              Canlı demo ücretsiz sunucuda barındırıldığı için uzun süre işlem yapılmadıysa ilk giriş isteğinin yanıt vermesi 20–30 saniye sürebilir.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
