import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { api } from '../lib/api';

const LOCK_STORAGE_KEY = 'halomuria_admin_login_guard';

function readLoginGuard(): { attempts: number; lockedUntil: number } {
  try {
    const raw = sessionStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as { attempts?: unknown; lockedUntil?: unknown };
    const attempts = Number.isFinite(Number(parsed.attempts)) ? Math.max(0, Math.min(20, Number(parsed.attempts))) : 0;
    const lockedUntil = Number.isFinite(Number(parsed.lockedUntil)) ? Number(parsed.lockedUntil) : 0;
    return { attempts, lockedUntil };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeLoginGuard(attempts: number, lockedUntil: number) {
  try {
    sessionStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify({ attempts, lockedUntil }));
  } catch {
    // Ignore storage errors
  }
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@sekolah.sch.id');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const guard = readLoginGuard();
    if (guard.lockedUntil > now) {
      const waitSec = Math.ceil((guard.lockedUntil - now) / 1000);
      setError(`Terlalu banyak percobaan gagal. Coba lagi dalam ${waitSec} detik.`);
      return;
    }

    setError('');
    setLoading(true);
    try {
      await api.login(email, password);
      writeLoginGuard(0, 0);
      navigate('/admin');
    } catch (err) {
      const nextAttempts = guard.attempts + 1;
      if (nextAttempts >= 5) {
        const lockUntil = Date.now() + 30_000;
        writeLoginGuard(0, lockUntil);
        setError('Terlalu banyak percobaan gagal. Akun dikunci sementara selama 30 detik.');
      } else {
        writeLoginGuard(nextAttempts, 0);
        setError(err instanceof Error ? err.message : 'Email atau kata sandi admin salah.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#FAF8F4] px-4 py-10 text-[#111315]">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 hover:text-[#111315]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Portal Publik</span>
        </Link>

        <div className="mt-6 rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-stone-200/50">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo variant="light" showBadge={false} size="md" />
            <div>
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-[#0024D8]">
                STUDIO REDAKSI HALOMURIA.COM
              </p>
              <h1 className="font-serif-editorial text-2xl font-bold">Masuk Akun Admin</h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-stone-600">
            Masuk untuk membuat edisi majalah baru, mengunggah artikel, foto, dan video ke Flipboard.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Email Admin</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF8F4] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#0F4C3A] focus:bg-white"
                  placeholder="admin@sekolah.sch.id"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Kata Sandi</label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF8F4] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#0F4C3A] focus:bg-white"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#0F4C3A] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0B3B2E] disabled:opacity-60"
            >
              {loading ? 'Memverifikasi...' : 'Masuk ke Studio Admin'}
            </button>
          </form>

          {/* Supabase Auth Info Box */}
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
            <div className="flex items-center gap-1.5 font-mono-meta text-[11px] font-semibold uppercase text-amber-900">
              <KeyRound className="h-3.5 w-3.5" />
              <span>Autentikasi Supabase Auth</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-950">
              Masuk menggunakan akun admin yang dibuat pada menu{' '}
              <strong>Authentication → Users</strong> di dashboard Supabase Anda (misal{' '}
              <code>admin@sekolah.sch.id</code>).
            </p>
          </div>
        </div>
      </div>

      <p className="mt-8 text-center font-mono-meta text-xs text-stone-500">
        HALO MURIA (halomuria.com) • Media Informasi Digital &amp; Sistem Redaksi e-Magazine
      </p>
    </div>
  );
}
