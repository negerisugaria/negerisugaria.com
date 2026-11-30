import { BookOpen, Lock, Menu, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Beranda' },
    { to: '/majalah', label: 'Rak Majalah' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF8F4]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C3A] text-white shadow-sm transition-transform group-hover:scale-105">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif-editorial text-xl font-bold tracking-tight text-[#111315]">
                SUARA KAMPUS
              </span>
              <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 font-mono-meta text-[10px] font-semibold tracking-wider text-amber-900 sm:inline-block">
                e-MAGAZINE
              </span>
            </div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-stone-500">
              Portal Majalah Digital Sekolah
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-semibold transition-colors ${
                isActive(link.to)
                  ? 'text-[#0F4C3A] underline decoration-2 underline-offset-8'
                  : 'text-stone-600 hover:text-[#111315]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="/#sorotan"
            className="text-sm font-semibold text-stone-600 transition-colors hover:text-[#111315]"
          >
            Sorotan Rubrik
          </a>
          <div className="h-5 w-px bg-stone-300" />
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#111315] shadow-xs transition hover:border-[#0F4C3A] hover:bg-[#0F4C3A] hover:text-white"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Studio Redaksi (Admin)</span>
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white p-2 text-stone-700 md:hidden"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-stone-200 bg-[#FAF8F4] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200/60"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4C3A] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Sparkles className="h-4 w-4" />
              <span>Masuk Studio Redaksi (Admin)</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
