import {
  BookOpen,
  Camera,
  Expand,
  FileText,
  Film,
  Maximize2,
  Play,
  Quote,
  Sparkles,
} from 'lucide-react';
import type React from 'react';
import { BrandLogo } from './BrandLogo';
import { formatDateId, parseVideoUrl } from '../lib/media';
import type { Magazine, MagazinePage } from '../types';

function stopFlipPropagation(e: React.SyntheticEvent) {
  e.stopPropagation();
}

interface CoverPageProps {
  magazine: Magazine;
}

export function CoverPage({ magazine }: CoverPageProps) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-stone-950 text-white select-none">
      <img
        src={magazine.coverImage}
        alt={magazine.title}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/55" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/50 to-transparent" />

      {/* Top Masthead */}
      <div className="relative z-10 border-b border-white/20 px-6 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo variant="cover" showBadge={false} size="sm" />
          <span
            className="rounded-full px-3 py-1 font-mono-meta text-[10px] font-semibold tracking-wider text-white shadow-sm"
            style={{ backgroundColor: magazine.accentColor || '#0F4C3A' }}
          >
            {magazine.editionLabel}
          </span>
        </div>
      </div>

      {/* Bottom Cover Feature */}
      <div className="relative z-10 px-6 pb-7 pt-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-black/40 px-3 py-1 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-amber-300 backdrop-blur-xs">
          <Sparkles className="h-3 w-3" />
          <span>{magazine.category}</span>
        </div>
        <h1 className="mt-3 font-serif-editorial text-3xl font-bold leading-[1.08] text-white sm:text-4xl">
          {magazine.title}
        </h1>
        <p className="mt-2.5 max-w-md text-xs leading-relaxed text-stone-200 sm:text-sm">
          {magazine.tagline}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-white/20 pt-3 font-mono-meta text-[10px] text-stone-300">
          <span>REDAKSI: {magazine.editorInChief}</span>
          <span>{formatDateId(magazine.publishedAt)}</span>
        </div>
      </div>
    </div>
  );
}

interface TocPageProps {
  magazine: Magazine;
  pages: MagazinePage[];
  onJumpToPage: (flipIndex: number) => void;
}

export function TocPage({ magazine, pages, onJumpToPage }: TocPageProps) {
  const accent = magazine.accentColor || '#0F4C3A';

  return (
    <div className="flip-page-left flex h-full w-full flex-col justify-between bg-[#FAF8F4] px-6 py-6 text-[#111315]">
      <div>
        <div className="flex items-center justify-between border-b border-stone-300 pb-3">
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-stone-500">
            {magazine.editionLabel}
          </span>
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-stone-500">
            DAFTAR ISI
          </span>
        </div>

        <div className="mt-5">
          <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
            PETA RUBRIK EDISI INI
          </p>
          <h2 className="mt-1 font-serif-editorial text-3xl font-bold tracking-tight text-[#111315]">
            Daftar Isi
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{magazine.description}</p>
        </div>

        <div className="magazine-scroll mt-5 max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
          {pages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500">
              Belum ada halaman konten pada edisi ini.
            </div>
          ) : (
            pages.map((p, idx) => {
              const flipPageIndex = idx + 2; // 0=cover, 1=toc, 2+=content
              const Icon = p.pageType === 'article' ? FileText : p.pageType === 'photo' ? Camera : Film;
              const typeLabel =
                p.pageType === 'article' ? 'Artikel' : p.pageType === 'photo' ? 'Foto' : 'Video';
              return (
                <button
                  key={p.id}
                  type="button"
                  onMouseDown={stopFlipPropagation}
                  onTouchStart={stopFlipPropagation}
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToPage(flipPageIndex);
                  }}
                  className="group flex w-full items-start justify-between gap-3 rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 text-left transition hover:border-stone-400 hover:shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-meta text-[9px] font-semibold uppercase text-white"
                        style={{ backgroundColor: accent }}
                      >
                        <Icon className="h-2.5 w-2.5" />
                        {typeLabel}
                      </span>
                      <span className="truncate font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                        {p.rubric}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 font-serif-editorial text-sm font-bold text-[#111315] group-hover:underline">
                      {p.title}
                    </p>
                    {p.author && <p className="mt-0.5 truncate text-[11px] text-stone-500">{p.author}</p>}
                  </div>
                  <span className="font-mono-meta text-sm font-bold text-stone-400 group-hover:text-[#111315]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-stone-200 pt-3 font-mono-meta text-[10px] text-stone-500">
        <span>HALO MURIA (halomuria.com) • {magazine.year}</span>
        <span>HAL. ii</span>
      </div>
    </div>
  );
}

interface ContentPageProps {
  magazine: Magazine;
  page: MagazinePage;
  displayNumber: number;
  isEvenSpreadSide: boolean;
  onOpenImage: (url: string, caption?: string) => void;
  onOpenArticle: (page: MagazinePage) => void;
}

export function ContentPage({
  magazine,
  page,
  displayNumber,
  isEvenSpreadSide,
  onOpenImage,
  onOpenArticle,
}: ContentPageProps) {
  const accent = magazine.accentColor || '#0F4C3A';
  const spineClass = isEvenSpreadSide ? 'flip-page-right' : 'flip-page-left';

  const HeaderBar = (
    <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: accent }}
        />
        <span className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-700">
          {page.rubric}
        </span>
      </div>
      <span className="font-mono-meta text-[10px] uppercase tracking-wider text-stone-400">
        {magazine.editionLabel}
      </span>
    </div>
  );

  const FooterBar = (
    <div className="mt-auto flex items-center justify-between border-t border-stone-200 pt-2.5 font-mono-meta text-[10px] text-stone-500">
      <span className="truncate">{page.author || magazine.editorInChief}</span>
      <span className="font-semibold text-stone-800">HAL. {String(displayNumber).padStart(2, '0')}</span>
    </div>
  );

  // 1. ARTICLE PAGE
  if (page.pageType === 'article') {
    const heroImage = page.mediaUrls[0];
    const paragraphs = page.content.split(/\n+/).filter((p) => p.trim().length > 0);

    return (
      <div className={`${spineClass} flex h-full w-full flex-col bg-[#FCFBF8] px-6 py-5 text-[#111315]`}>
        {HeaderBar}

        <div className="magazine-scroll my-3 flex-1 overflow-y-auto pr-1">
          <h2 className="font-serif-editorial text-xl font-bold leading-snug text-[#111315] sm:text-2xl">
            {page.title}
          </h2>
          {page.subtitle && (
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-stone-600">{page.subtitle}</p>
          )}
          {page.author && (
            <p className="mt-1.5 font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
              Oleh {page.author}
            </p>
          )}

          {heroImage && (
            <div
              onMouseDown={stopFlipPropagation}
              onTouchStart={stopFlipPropagation}
              onClick={(e) => {
                e.stopPropagation();
                onOpenImage(heroImage, page.mediaCaption || page.title);
              }}
              className="group relative mt-3 cursor-zoom-in overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
            >
              <img
                src={heroImage}
                alt={page.title}
                className="h-36 w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute right-2 bottom-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" />
              </span>
              {page.mediaCaption && (
                <p className="bg-stone-100 px-3 py-1.5 text-[10px] italic text-stone-600">
                  {page.mediaCaption}
                </p>
              )}
            </div>
          )}

          {page.quote && (
            <blockquote
              className="my-3 rounded-r-xl border-l-4 bg-stone-100/80 px-3.5 py-2.5 text-xs italic leading-relaxed text-stone-800"
              style={{ borderColor: accent }}
            >
              <Quote className="mb-1 h-3.5 w-3.5 opacity-60" style={{ color: accent }} />
              “{page.quote}”
            </blockquote>
          )}

          <div
            className={`mt-3 space-y-2.5 text-[12px] leading-[1.68] text-stone-800 ${
              page.layoutStyle === 'editorial' ? 'sm:columns-2 sm:gap-5' : ''
            }`}
          >
            {paragraphs.map((para, i) => (
              <p key={i} className={i === 0 ? 'editorial-dropcap' : ''}>
                {para}
              </p>
            ))}
          </div>
        </div>

        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onMouseDown={stopFlipPropagation}
            onTouchStart={stopFlipPropagation}
            onClick={(e) => {
              e.stopPropagation();
              onOpenArticle(page);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-stone-700 shadow-2xs transition hover:border-[#0F4C3A] hover:text-[#0F4C3A]"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Baca Mode Penuh</span>
          </button>
        </div>

        {FooterBar}
      </div>
    );
  }

  // 2. PHOTO / GALLERY PAGE
  if (page.pageType === 'photo') {
    const photos = page.mediaUrls;

    return (
      <div className={`${spineClass} flex h-full w-full flex-col bg-[#F7F4EE] px-6 py-5 text-[#111315]`}>
        {HeaderBar}

        <div className="magazine-scroll my-3 flex-1 overflow-y-auto pr-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif-editorial text-xl font-bold leading-snug text-[#111315]">
                {page.title}
              </h2>
              {page.subtitle && <p className="mt-1 text-xs text-stone-600">{page.subtitle}</p>}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-mono-meta text-[10px] font-semibold text-amber-900">
              <Camera className="h-3 w-3" />
              {photos.length} Foto
            </span>
          </div>

          {/* Gallery Layouts */}
          {photos.length === 0 ? (
            <div className="mt-4 flex h-48 items-center justify-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-500">
              Belum ada foto diunggah.
            </div>
          ) : page.layoutStyle === 'full-bleed' || photos.length === 1 ? (
            <div
              onMouseDown={stopFlipPropagation}
              onTouchStart={stopFlipPropagation}
              onClick={(e) => {
                e.stopPropagation();
                onOpenImage(photos[0], page.mediaCaption || page.title);
              }}
              className="group relative mt-3 cursor-zoom-in overflow-hidden rounded-2xl border border-stone-200 bg-stone-900 shadow-sm"
            >
              <img
                src={photos[0]}
                alt={page.title}
                className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute right-3 top-3 rounded-full bg-black/55 p-2 text-white backdrop-blur-xs">
                <Expand className="h-3.5 w-3.5" />
              </div>
              {page.mediaCaption && (
                <p className="absolute inset-x-0 bottom-0 p-3 text-xs text-white/95">{page.mediaCaption}</p>
              )}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {photos.slice(0, 4).map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onMouseDown={stopFlipPropagation}
                  onTouchStart={stopFlipPropagation}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenImage(url, page.mediaCaption || `${page.title} (${idx + 1})`);
                  }}
                  className={`group relative overflow-hidden rounded-xl border border-stone-200 bg-stone-200 text-left ${
                    photos.length === 3 && idx === 0 ? 'col-span-2 h-40' : 'h-36'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${page.title} ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-2 bottom-2 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100">
                    <Expand className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          )}

          {page.mediaCaption && photos.length > 1 && (
            <p className="mt-2 font-mono-meta text-[10px] text-stone-500">{page.mediaCaption}</p>
          )}

          {page.content && (
            <p className="mt-3 text-xs leading-relaxed text-stone-700">{page.content}</p>
          )}
        </div>

        {FooterBar}
      </div>
    );
  }

  // 3. VIDEO PAGE
  const videoUrl = page.mediaUrls[0] || '';
  const posterUrl = page.mediaUrls[1] || '/seed/video-poster.svg';
  const parsed = parseVideoUrl(videoUrl);

  return (
    <div className={`${spineClass} flex h-full w-full flex-col bg-[#121417] px-6 py-5 text-white`}>
      <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-rose-500" />
          <span className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-300">
            {page.rubric}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-mono-meta text-[10px] text-stone-200">
          <Play className="h-2.5 w-2.5 fill-current" />
          VIDEO
        </span>
      </div>

      <div className="magazine-scroll my-3 flex-1 overflow-y-auto pr-1">
        <h2 className="font-serif-editorial text-xl font-bold leading-snug text-white">
          {page.title}
        </h2>
        {page.subtitle && <p className="mt-1 text-xs text-stone-300">{page.subtitle}</p>}

        {/* Video Player Container - stops propagation so video controls work cleanly */}
        <div
          onMouseDown={stopFlipPropagation}
          onTouchStart={stopFlipPropagation}
          onPointerDown={stopFlipPropagation}
          onClick={stopFlipPropagation}
          className="mt-3 overflow-hidden rounded-xl border border-white/15 bg-black shadow-lg"
        >
          {!videoUrl ? (
            <div className="flex aspect-video items-center justify-center text-xs text-stone-400">
              Video belum tersedia.
            </div>
          ) : parsed.type === 'youtube' || parsed.type === 'vimeo' ? (
            <iframe
              src={parsed.embedUrl}
              title={page.title}
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : parsed.embedUrl ? (
            <video
              src={parsed.embedUrl}
              poster={posterUrl}
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full bg-black object-contain"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center text-xs text-stone-400">
              URL video diblokir karena tidak memenuhi standar keamanan HTTPS.
            </div>
          )}
        </div>

        {page.mediaCaption && (
          <p className="mt-2 font-mono-meta text-[10px] text-stone-400">{page.mediaCaption}</p>
        )}

        {page.content && (
          <p className="mt-3 text-xs leading-relaxed text-stone-300">{page.content}</p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-white/15 pt-2.5 font-mono-meta text-[10px] text-stone-400">
        <span className="truncate">{page.author || 'Tim Multimedia Sekolah'}</span>
        <span className="font-semibold text-white">HAL. {String(displayNumber).padStart(2, '0')}</span>
      </div>
    </div>
  );
}

interface ColophonPageProps {
  magazine: Magazine;
  onJumpToCover: () => void;
}

export function ColophonPage({ magazine, onJumpToCover }: ColophonPageProps) {
  return (
    <div className="flip-page-left flex h-full w-full flex-col justify-between bg-[#F3EFE6] px-7 py-7 text-[#111315]">
      <div>
        <div className="flex items-center justify-between border-b border-stone-300 pb-3">
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-stone-500">
            CATATAN REDAKSI
          </span>
          <BookOpen className="h-4 w-4 text-stone-500" />
        </div>
        <h3 className="mt-6 font-serif-editorial text-2xl font-bold text-[#111315]">
          Kolofon &amp; Redaksi Sekolah
        </h3>
        <p className="mt-3 text-xs leading-relaxed text-stone-700">
          Edisi <strong>{magazine.title}</strong> ({magazine.editionLabel}) diterbitkan sebagai media
          literasi, dokumentasi prestasi, serta ruang kreativitas siswa dalam bentuk e-Magazine Flipboard.
        </p>

        <div className="mt-5 space-y-2 rounded-xl border border-stone-300/80 bg-white/70 p-4 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-stone-500">Pemimpin Redaksi</span>
            <span className="font-semibold text-right">{magazine.editorInChief}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone-500">Kategori Edisi</span>
            <span className="font-semibold">{magazine.category}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone-500">Tanggal Terbit</span>
            <span className="font-semibold">{formatDateId(magazine.publishedAt)}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onMouseDown={stopFlipPropagation}
        onTouchStart={stopFlipPropagation}
        onClick={(e) => {
          e.stopPropagation();
          onJumpToCover();
        }}
        className="w-full rounded-full border border-stone-400 bg-white py-2.5 text-xs font-semibold text-stone-800 transition hover:bg-[#111315] hover:text-white"
      >
        Kembali ke Sampul Depan
      </button>
    </div>
  );
}

export function BackCoverPage({ magazine }: { magazine: Magazine }) {
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-7 py-8 text-white select-none"
      style={{ backgroundColor: magazine.accentColor || '#0F4C3A' }}
    >
      <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/45 to-transparent" />
      <div>
        <p className="font-mono-meta text-[10px] uppercase tracking-[0.25em] text-white/70">
          HALOMURIA.COM DIGITAL HUB
        </p>
        <h2 className="mt-3 font-serif-editorial text-3xl font-bold leading-tight text-white">
          Media Informasi Digital &amp; Ruang Literasi Muria.
        </h2>
      </div>

      <div className="border-t border-white/25 pt-4">
        <p className="text-xs leading-relaxed text-white/85">
          Kirimkan artikel, esai foto, atau liputan video terbaikmu melalui redaksi Media Informasi
          Digital Halo Muria.
        </p>
        <div className="mt-4 flex items-center justify-between font-mono-meta text-[10px] text-white/75">
          <span>{magazine.editionLabel}</span>
          <span>© {magazine.year} HALO MURIA</span>
        </div>
      </div>
    </div>
  );
}
