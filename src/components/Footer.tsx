import { BookOpen, Compass, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-[#111315] text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C3A] text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif-editorial text-xl font-bold text-white">SUARA KAMPUS</h3>
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-stone-400">
                  Digital School e-Magazine Hub
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-400">
              Platform majalah digital interaktif sekolah yang memadukan jurnalisme siswa, esai foto, dan
              liputan video dalam pengalaman membaca Flipboard modern.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
              Navigasi Publik
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Beranda Utama
                </Link>
              </li>
              <li>
                <Link to="/majalah" className="transition hover:text-white">
                  Rak Edisi Majalah
                </Link>
              </li>
              <li>
                <a href="/#sorotan" className="transition hover:text-white">
                  Sorotan Artikel &amp; Media
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
              Redaksi &amp; Pengelola
            </h4>
            <div className="mt-4 rounded-2xl border border-stone-800 bg-stone-900/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Studio Redaksi Terintegrasi</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                Tim redaksi atau admin sekolah dapat menyusun artikel, mengunggah foto, dan menyematkan video
                langsung menjadi halaman majalah Flipboard.
              </p>
              <Link
                to="/admin"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Buka Dashboard Admin →</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-stone-800 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Suara Kampus — Portal e-Magazine Digital Sekolah.</p>
          <p className="font-mono-meta">Artikel • Galeri Foto • Liputan Video • Flipboard Reader</p>
        </div>
      </div>
    </footer>
  );
}
