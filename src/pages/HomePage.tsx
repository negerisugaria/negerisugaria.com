import {
  ArrowRight,
  BookOpen,
  Camera,
  FileText,
  Film,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { BrandLogo } from '../components/BrandLogo';
import { MagazineCard } from '../components/MagazineCard';
import { Navbar } from '../components/Navbar';
import { api } from '../lib/api';
import { formatDateId } from '../lib/media';
import { isSecretKeyUsed, isSupabaseConfigured } from '../lib/supabase';
import type { HighlightItem, Magazine } from '../types';

export function HomePage() {
  const [magazines, setMagazines] = useState<Magazine[]>([]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    Promise.all([api.getMagazines(), api.getHighlights()])
      .then(([magRes, hlRes]) => {
        setMagazines(magRes.magazines);
        setHighlights(hlRes.highlights);
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat data majalah dari Supabase.');
      })
      .finally(() => setLoading(false));
  }, []);

  const featured = magazines[0];
  const totalViews = magazines.reduce((acc, m) => acc + m.views, 0);
  const totalPages = magazines.reduce((acc, m) => acc + (m.pageCount ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111315]">
      <Navbar />

      {/* HERO SPOTLIGHT — Editorial Tokyo Voice + Surya Energi Modern Clean */}
      <section className="relative overflow-hidden border-b border-stone-200 bg-gradient-to-b from-[#FAF8F4] to-[#F1ECE2]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          {loading ? (
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="h-80 animate-pulse rounded-3xl bg-stone-200/70 lg:col-span-7" />
              <div className="h-96 animate-pulse rounded-3xl bg-stone-200/70 lg:col-span-5" />
            </div>
          ) : featured ? (
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#0F4C3A]/25 bg-[#0F4C3A]/10 px-3.5 py-1.5 font-mono-meta text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0F4C3A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Edisi Terbaru • {featured.editionLabel}</span>
                </div>

                <h1 className="mt-5 font-serif-editorial text-4xl font-bold leading-[1.08] tracking-tight text-[#111315] sm:text-5xl lg:text-6xl">
                  {featured.title}
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
                  {featured.description}
                </p>

                {/* Metrics badges */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 shadow-2xs">
                    <FileText className="h-4 w-4 text-[#0F4C3A]" />
                    {featured.articleCount ?? 0} Artikel Editorial
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 shadow-2xs">
                    <Camera className="h-4 w-4 text-amber-700" />
                    {featured.photoCount ?? 0} Galeri Foto
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 shadow-2xs">
                    <Film className="h-4 w-4 text-rose-700" />
                    {featured.videoCount ?? 0} Liputan Video
                  </span>
                </div>

                {/* CTA Buttons */}
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to={`/baca/${featured.slug}`}
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#0F4C3A] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#0F4C3A]/20 transition hover:-translate-y-0.5 hover:bg-[#0B3B2E]"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>Baca Majalah (Flipboard)</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/majalah"
                    className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#111315] transition hover:border-stone-500"
                  >
                    <span>Jelajahi Rak Majalah</span>
                  </Link>
                </div>

                <p className="mt-5 font-mono-meta text-xs text-stone-500">
                  Redaksi: {featured.editorInChief} • Terbit {formatDateId(featured.publishedAt)}
                </p>
              </div>

              {/* 3D Editorial Magazine Cover Display */}
              <div className="lg:col-span-5">
                <Link
                  to={`/baca/${featured.slug}`}
                  className="group relative mx-auto block max-w-sm"
                >
                  <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-[#0F4C3A]/20 via-amber-400/20 to-transparent blur-2xl transition group-hover:opacity-90" />
                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-stone-300 bg-stone-900 shadow-2xl transition duration-500 group-hover:-rotate-1 group-hover:scale-[1.02]">
                    <img
                      src={featured.coverImage}
                      alt={featured.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/50 to-transparent" />
                    <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2">
                      <BrandLogo variant="cover" showBadge={false} size="sm" />
                      <span className="rounded-full bg-white/20 px-3 py-1 font-mono-meta text-[10px] font-semibold text-white backdrop-blur-md">
                        FLIPBOARD
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-amber-300">
                        {featured.editionLabel}
                      </span>
                      <h2 className="mt-1.5 font-serif-editorial text-2xl font-bold leading-snug">
                        {featured.title}
                      </h2>
                      <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#111315]">
                        <span>Buka Halaman</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          ) : isSecretKeyUsed ? (
            <div className="rounded-3xl border border-rose-300 bg-rose-50 p-10 text-center">
              <h1 className="font-serif-editorial text-3xl font-bold text-rose-950">
                API Key Supabase Salah (Memakai Secret Key)
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-rose-900">
                <code>VITE_SUPABASE_ANON_KEY</code> saat ini masih berisi <code>sb_secret_...</code>.
                Ganti di GitHub Secrets dengan <strong>Publishable key</strong> (<code>sb_publishable_...</code>)
                atau <strong>anon public</strong> key (<code>eyJ...</code>), lalu rebuild ulang.
              </p>
            </div>
          ) : !isSupabaseConfigured ? (
            <div className="rounded-3xl border border-amber-300 bg-amber-50 p-10 text-center">
              <h1 className="font-serif-editorial text-3xl font-bold text-amber-950">
                Konfigurasi Supabase Diperlukan
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-amber-900">
                Tambahkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> pada
                file <code>.env</code> (atau GitHub Repository Secrets), lalu jalankan skrip{' '}
                <code>supabase/schema.sql</code> di SQL Editor Supabase Anda.
              </p>
            </div>
          ) : loadError ? (
            <div className="rounded-3xl border border-rose-300 bg-rose-50 p-10 text-center">
              <h1 className="font-serif-editorial text-2xl font-bold text-rose-950">
                Gagal Terhubung ke Database Supabase
              </h1>
              <p className="mx-auto mt-2 max-w-xl text-sm text-rose-900">{loadError}</p>
              <p className="mx-auto mt-2 max-w-xl text-xs text-rose-800">
                Pastikan skrip <code>supabase/schema.sql</code> sudah dijalankan di Supabase SQL Editor.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
              <h1 className="font-serif-editorial text-3xl font-bold">
                Halo Muria (halomuria.com) — Media Informasi Digital
              </h1>
              <p className="mt-2 text-stone-600">Belum ada edisi e-Magazine yang dipublikasikan.</p>
              <Link
                to="/admin"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0F4C3A] px-6 py-3 text-sm font-semibold text-white"
              >
                Buat Edisi di Studio Admin
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* STATS STRIP — Surya Energi Clean Institutional Metrics */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-stone-200 sm:grid-cols-4">
          <div className="px-6 py-7">
            <div className="flex items-center gap-2 font-mono-meta text-xs uppercase tracking-wider text-stone-500">
              <BookOpen className="h-4 w-4 text-[#0F4C3A]" />
              <span>Edisi Terbit</span>
            </div>
            <p className="mt-2 font-serif-editorial text-3xl font-bold text-[#111315]">
              {magazines.length}
            </p>
          </div>
          <div className="px-6 py-7">
            <div className="flex items-center gap-2 font-mono-meta text-xs uppercase tracking-wider text-stone-500">
              <Layers className="h-4 w-4 text-[#0F4C3A]" />
              <span>Total Rubrik</span>
            </div>
            <p className="mt-2 font-serif-editorial text-3xl font-bold text-[#111315]">
              {totalPages}
            </p>
          </div>
          <div className="px-6 py-7">
            <div className="flex items-center gap-2 font-mono-meta text-xs uppercase tracking-wider text-stone-500">
              <Users className="h-4 w-4 text-[#0F4C3A]" />
              <span>Total Pembaca</span>
            </div>
            <p className="mt-2 font-serif-editorial text-3xl font-bold text-[#111315]">
              {totalViews.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="px-6 py-7">
            <div className="flex items-center gap-2 font-mono-meta text-xs uppercase tracking-wider text-stone-500">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Format Baca</span>
            </div>
            <p className="mt-2 font-serif-editorial text-2xl font-bold text-[#111315]">
              3D Flipboard
            </p>
          </div>
        </div>
      </section>

      {/* RAK MAJALAH — Kemendikdasmen DigiHub Style */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-meta text-xs font-semibold uppercase tracking-[0.22em] text-[#0024D8]">
              HALOMURIA.COM DIGITAL HUB
            </p>
            <h2 className="mt-1 font-serif-editorial text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl">
              Rak Edisi e-Magazine
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">
              Pilih edisi majalah digital di bawah ini untuk membuka pengalaman membaca interaktif
              Flipboard lengkap dengan artikel, galeri foto, dan liputan video.
            </p>
          </div>
          <Link
            to="/majalah"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#0F4C3A] hover:underline"
          >
            <span>Lihat Arsip Lengkap</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {magazines.slice(0, 6).map((mag) => (
            <MagazineCard key={mag.id} magazine={mag} />
          ))}
        </div>
      </section>

      {/* SOROTAN RUBRIK — Tokyo Voice Editorial Grid */}
      <section id="sorotan" className="border-t border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-meta text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">
                VOICE &amp; MULTIMEDIA
              </p>
              <h2 className="mt-1 font-serif-editorial text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl">
                Sorotan Artikel, Foto &amp; Video
              </h2>
            </div>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {highlights.slice(0, 6).map((item) => {
              const Icon =
                item.pageType === 'article'
                  ? FileText
                  : item.pageType === 'photo'
                  ? Camera
                  : Film;
              const badge =
                item.pageType === 'article'
                  ? 'Artikel'
                  : item.pageType === 'photo'
                  ? 'Galeri Foto'
                  : 'Liputan Video';
              const thumb =
                item.pageType === 'video'
                  ? item.mediaUrls[1] || '/seed/video-poster.svg'
                  : item.mediaUrls[0];

              return (
                <Link
                  key={item.id}
                  to={`/baca/${item.magazineSlug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FAF8F4] p-5 transition hover:-translate-y-0.5 hover:border-stone-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-meta text-[10px] font-semibold uppercase text-white"
                        style={{ backgroundColor: item.magazineAccent || '#0F4C3A' }}
                      >
                        <Icon className="h-3 w-3" />
                        {badge}
                      </span>
                      <span className="font-mono-meta text-[10px] uppercase text-stone-500">
                        {item.rubric}
                      </span>
                    </div>

                    {thumb && (
                      <div className="mt-3.5 overflow-hidden rounded-xl border border-stone-200 bg-stone-200">
                        <img
                          src={thumb}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}

                    <h3 className="mt-3.5 font-serif-editorial text-xl font-bold leading-snug text-[#111315] group-hover:text-[#0F4C3A]">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-200/80 pt-3 text-[11px] text-stone-500">
                    <span className="truncate font-medium">{item.magazineEdition}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0F4C3A]">
                      Buka <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
