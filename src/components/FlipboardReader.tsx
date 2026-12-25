import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Expand,
  FileText,
  List,
  Minimize2,
  Share2,
  Smartphone,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PageFlip } from 'page-flip';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { Magazine, MagazinePage } from '../types';
import { BackCoverPage, ColophonPage, ContentPage, CoverPage, TocPage } from './FlipPageRenderer';

interface FlipboardReaderProps {
  magazine: Magazine;
  backLink?: string;
  backLabel?: string;
  isPreview?: boolean;
}

type LogicalPage =
  | { kind: 'cover'; label: string }
  | { kind: 'toc'; label: string }
  | { kind: 'content'; label: string; page: MagazinePage; contentNumber: number }
  | { kind: 'colophon'; label: string }
  | { kind: 'backcover'; label: string };

export function FlipboardReader({
  magazine,
  backLink = '/majalah',
  backLabel = 'Rak Majalah',
  isPreview = false,
}: FlipboardReaderProps) {
  const contentPages = useMemo(() => magazine.pages ?? [], [magazine.pages]);

  // Build balanced logical pages: Cover(0) + TOC(1) + Content(2..N+1) + [Colophon if needed for spread balance] + BackCover
  const logicalPages = useMemo<LogicalPage[]>(() => {
    const list: LogicalPage[] = [
      { kind: 'cover', label: 'Sampul' },
      { kind: 'toc', label: 'Daftar Isi' },
      ...contentPages.map((p, idx) => ({
        kind: 'content' as const,
        label: `Hal. ${idx + 1}: ${p.title}`,
        page: p,
        contentNumber: idx + 1,
      })),
    ];

    // Total with BackCover = list.length + 1. Keep total even so front & back covers align on spread mode.
    if ((list.length + 1) % 2 !== 0) {
      list.push({ kind: 'colophon', label: 'Kolofon' });
    }
    list.push({ kind: 'backcover', label: 'Sampul Belakang' });
    return list;
  }, [contentPages]);

  const readerRootRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);

  const [itemContainers, setItemContainers] = useState<HTMLDivElement[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [singleMode, setSingleMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false
  );
  const [zoom, setZoom] = useState<number>(1);
  const [tocOpen, setTocOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);
  const [readingArticle, setReadingArticle] = useState<MagazinePage | null>(null);

  // Step 1: Create detached page item containers for React portals
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    host.innerHTML = '';
    const block = document.createElement('div');
    block.className = 'mx-auto';
    host.appendChild(block);

    const containers: HTMLDivElement[] = logicalPages.map((lp) => {
      const item = document.createElement('div');
      item.className = 'overflow-hidden bg-[#FAF8F4]';
      if (lp.kind === 'cover' || lp.kind === 'backcover') {
        item.dataset.density = 'hard';
      }
      block.appendChild(item);
      return item;
    });

    setItemContainers(containers);

    return () => {
      pageFlipRef.current?.destroy();
      pageFlipRef.current = null;
      host.innerHTML = '';
      setItemContainers([]);
    };
  }, [logicalPages, singleMode]);

  // Step 2: Initialize PageFlip after portal containers mount
  useEffect(() => {
    const host = hostRef.current;
    if (!host || itemContainers.length === 0) return;
    const block = host.firstElementChild as HTMLElement | null;
    if (!block) return;

    const pf = new PageFlip(block, {
      width: 520,
      height: 690,
      size: 'stretch',
      minWidth: 290,
      maxWidth: 620,
      minHeight: 400,
      maxHeight: 820,
      drawShadow: true,
      flippingTime: 650,
      usePortrait: singleMode,
      autoSize: true,
      maxShadowOpacity: 0.45,
      showCover: true,
      mobileScrollSupport: false,
      disableFlipByClick: true,
      useMouseEvents: true,
      swipeDistance: 35,
    });

    pf.loadFromHTML(itemContainers);
    pf.on('flip', (e) => {
      if (typeof e.data === 'number') {
        setCurrentPage(e.data);
      }
    });

    pageFlipRef.current = pf;
    setCurrentPage(0);

    return () => {
      pf.destroy();
      if (pageFlipRef.current === pf) {
        pageFlipRef.current = null;
      }
    };
  }, [itemContainers, singleMode]);

  const flipPrev = useCallback(() => {
    pageFlipRef.current?.flipPrev();
  }, []);

  const flipNext = useCallback(() => {
    pageFlipRef.current?.flipNext();
  }, []);

  const jumpToPage = useCallback((pageIdx: number) => {
    pageFlipRef.current?.flip(pageIdx);
    setTocOpen(false);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxImage || readingArticle) {
        if (e.key === 'Escape') {
          setLightboxImage(null);
          setReadingArticle(null);
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        flipPrev();
      } else if (e.key === 'ArrowRight') {
        flipNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipPrev, flipNext, lightboxImage, readingArticle]);

  // Fullscreen state tracking
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!readerRootRef.current) return;
    if (!document.fullscreenElement) {
      await readerRootRef.current.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      ref={readerRootRef}
      className="flex min-h-screen flex-col bg-[#16181D] text-stone-100"
    >
      {/* Top Flipboard Control Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111317]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={backLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </Link>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="font-mono-meta text-[10px] uppercase tracking-wider text-amber-300">
                  {magazine.editionLabel}
                </span>
                {isPreview && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono-meta text-[10px] font-semibold text-amber-300">
                    MODE PRATINJAU
                  </span>
                )}
              </div>
              <h1 className="line-clamp-1 font-serif-editorial text-base font-bold text-white">
                {magazine.title}
              </h1>
            </div>
          </div>

          {/* Center Page Counter */}
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono-meta text-xs text-stone-200">
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Hal. {currentPage + 1} / {logicalPages.length}
            </span>
          </div>

          {/* Right Toolbar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTocOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              title="Daftar Isi"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Daftar Isi</span>
            </button>

            <button
              type="button"
              onClick={() => setSingleMode((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              title={singleMode ? 'Mode 2 Halaman (Spread)' : 'Mode 1 Halaman'}
            >
              {singleMode ? <Columns2 className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
              <span className="hidden lg:inline">{singleMode ? '2 Halaman' : '1 Halaman'}</span>
            </button>

            <button
              type="button"
              onClick={() => setZoom((z) => (z >= 1.2 ? 1 : Number((z + 0.1).toFixed(1))))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              title="Perbesar / Perkecil"
            >
              {zoom > 1 ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{Math.round(zoom * 100)}%</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              title="Layar Penuh"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              title="Salin Tautan Majalah"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{copied ? 'Tersalin' : 'Bagikan'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Flipboard Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-auto px-3 py-6 sm:px-8">
        {/* Left Navigation Button */}
        <button
          type="button"
          onClick={flipPrev}
          disabled={currentPage === 0}
          aria-label="Halaman Sebelumnya"
          className="fixed left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-black/65 p-3 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#0F4C3A] disabled:pointer-events-none disabled:opacity-25 sm:left-6"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        {/* Book Canvas */}
        <div
          className="transition-transform duration-200"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            width: singleMode ? 'min(92vw, 520px)' : 'min(94vw, 1060px)',
          }}
        >
          <div
            ref={hostRef}
            className="mx-auto drop-shadow-[0_28px_55px_rgba(0,0,0,0.65)]"
          />
        </div>

        {/* Right Navigation Button */}
        <button
          type="button"
          onClick={flipNext}
          disabled={currentPage >= logicalPages.length - 1}
          aria-label="Halaman Berikutnya"
          className="fixed right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-black/65 p-3 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#0F4C3A] disabled:pointer-events-none disabled:opacity-25 sm:right-6"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Portals rendering each React page inside PageFlip containers */}
        {itemContainers.map((container, idx) => {
          const lp = logicalPages[idx];
          if (!lp) return null;

          let node: React.ReactNode = null;
          if (lp.kind === 'cover') {
            node = <CoverPage magazine={magazine} />;
          } else if (lp.kind === 'toc') {
            node = <TocPage magazine={magazine} pages={contentPages} onJumpToPage={jumpToPage} />;
          } else if (lp.kind === 'content') {
            node = (
              <ContentPage
                magazine={magazine}
                page={lp.page}
                displayNumber={lp.contentNumber}
                isEvenSpreadSide={idx % 2 === 0}
                onOpenImage={(url, caption) => setLightboxImage({ url, caption })}
                onOpenArticle={(p) => setReadingArticle(p)}
              />
            );
          } else if (lp.kind === 'colophon') {
            node = <ColophonPage magazine={magazine} onJumpToCover={() => jumpToPage(0)} />;
          } else if (lp.kind === 'backcover') {
            node = <BackCoverPage magazine={magazine} />;
          }

          return createPortal(<div className="h-full w-full">{node}</div>, container, `flip-page-${idx}`);
        })}

        {/* Slide-over Table of Contents Drawer */}
        {tocOpen && (
          <div className="fixed inset-y-0 right-0 z-40 w-80 border-l border-white/15 bg-[#111317] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-serif-editorial text-lg font-bold text-white">Navigasi Halaman</h2>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="magazine-scroll mt-4 max-h-[calc(100vh-110px)] space-y-2 overflow-y-auto pr-1">
              {logicalPages.map((lp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToPage(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                    currentPage === idx
                      ? 'bg-[#0F4C3A] text-white'
                      : 'bg-white/5 text-stone-300 hover:bg-white/10'
                  }`}
                >
                  <span className="line-clamp-1 font-medium">{lp.label}</span>
                  <span className="font-mono-meta text-[10px] opacity-75">#{idx + 1}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Thumbnail Scrubber */}
      <div className="border-t border-white/10 bg-[#111317]/95 px-4 py-2.5">
        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto pb-1">
          {logicalPages.map((lp, idx) => {
            const active = currentPage === idx || (!singleMode && currentPage + 1 === idx && idx > 0);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => jumpToPage(idx)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-left transition ${
                  active
                    ? 'border-emerald-400 bg-[#0F4C3A]/80 text-white'
                    : 'border-white/10 bg-white/5 text-stone-400 hover:border-white/30 hover:text-stone-200'
                }`}
              >
                <span className="block font-mono-meta text-[9px] uppercase opacity-75">
                  {lp.kind === 'cover'
                    ? 'Cover'
                    : lp.kind === 'toc'
                    ? 'Daftar Isi'
                    : lp.kind === 'content'
                    ? lp.page.pageType.toUpperCase()
                    : lp.kind === 'colophon'
                    ? 'Kolofon'
                    : 'Back'}
                </span>
                <span className="block max-w-[110px] truncate text-[11px] font-medium">
                  {lp.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="max-h-[90vh] max-w-5xl text-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.caption || 'Foto Majalah'}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto rounded-xl object-contain shadow-2xl"
            />
            {lightboxImage.caption && (
              <p className="mt-3 text-sm text-stone-300">{lightboxImage.caption}</p>
            )}
          </div>
        </div>
      )}

      {/* Full Article Reading Modal */}
      {readingArticle && (
        <div
          onClick={() => setReadingArticle(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="magazine-scroll max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#FAF8F4] p-6 text-[#111315] shadow-2xl sm:p-10"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#0F4C3A]" />
                <span className="font-mono-meta text-xs font-semibold uppercase tracking-widest text-[#0F4C3A]">
                  {readingArticle.rubric}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="rounded-full border border-stone-300 p-1.5 text-stone-600 hover:bg-stone-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2 className="mt-5 font-serif-editorial text-3xl font-bold leading-tight text-[#111315]">
              {readingArticle.title}
            </h2>
            {readingArticle.subtitle && (
              <p className="mt-2 text-base text-stone-600">{readingArticle.subtitle}</p>
            )}
            {readingArticle.author && (
              <p className="mt-2 font-mono-meta text-xs uppercase tracking-wider text-stone-500">
                Oleh {readingArticle.author}
              </p>
            )}

            {readingArticle.mediaUrls[0] && (
              <img
                src={readingArticle.mediaUrls[0]}
                alt={readingArticle.title}
                referrerPolicy="no-referrer"
                className="mt-5 max-h-80 w-full rounded-xl object-cover"
              />
            )}

            {readingArticle.quote && (
              <blockquote className="my-6 border-l-4 border-[#0F4C3A] bg-stone-100 px-5 py-3 font-serif-editorial text-lg italic text-stone-800">
                “{readingArticle.quote}”
              </blockquote>
            )}

            <div className="mt-5 space-y-4 text-base leading-relaxed text-stone-800">
              {readingArticle.content
                .split(/\n+/)
                .filter((p) => p.trim())
                .map((para, idx) => (
                  <p key={idx} className={idx === 0 ? 'editorial-dropcap' : ''}>
                    {para}
                  </p>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
