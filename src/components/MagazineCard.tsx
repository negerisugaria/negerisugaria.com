import { BookOpen, Eye, FileText, Image as ImageIcon, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateId } from '../lib/media';
import type { Magazine } from '../types';

interface MagazineCardProps {
  magazine: Magazine;
}

export function MagazineCard({ magazine }: MagazineCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      {/* Cover Preview with Realistic Magazine Spine */}
      <Link to={`/baca/${magazine.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-stone-900">
        <img
          src={magazine.coverImage}
          alt={magazine.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />
        {/* Left Spine Shadow */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/45 to-transparent" />

        {/* Edition Badge */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
          <span
            className="rounded-full px-3 py-1 font-mono-meta text-[10px] font-semibold tracking-wider text-white shadow-sm"
            style={{ backgroundColor: magazine.accentColor || '#0F4C3A' }}
          >
            {magazine.editionLabel}
          </span>
          <span className="rounded-full bg-black/55 px-2.5 py-1 font-mono-meta text-[10px] font-medium text-white backdrop-blur-xs">
            {magazine.year}
          </span>
        </div>

        {/* Cover Editorial Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-amber-300">
            {magazine.category}
          </p>
          <h3 className="mt-1.5 font-serif-editorial text-2xl font-bold leading-tight text-white">
            {magazine.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-xs text-stone-200/90">{magazine.tagline}</p>
        </div>
      </Link>

      {/* Metadata & Action */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-stone-600">
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-1">
              <FileText className="h-3.5 w-3.5 text-[#0F4C3A]" />
              {magazine.articleCount ?? 0} Artikel
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-1">
              <ImageIcon className="h-3.5 w-3.5 text-amber-700" />
              {magazine.photoCount ?? 0} Foto
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-1">
              <Video className="h-3.5 w-3.5 text-rose-700" />
              {magazine.videoCount ?? 0} Video
            </span>
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">
            {magazine.description}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
          <div className="flex items-center gap-3 text-xs text-stone-500">
            <span>{formatDateId(magazine.publishedAt)}</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {magazine.views}
            </span>
          </div>
          <Link
            to={`/baca/${magazine.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0F4C3A]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Baca Flipboard</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
