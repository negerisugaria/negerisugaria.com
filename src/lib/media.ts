import { isSafeMediaUrl } from './security';

export function parseVideoUrl(url: string): {
  type: 'youtube' | 'vimeo' | 'direct';
  embedUrl: string;
} {
  const trimmed = url.trim();
  if (!trimmed) return { type: 'direct', embedUrl: '' };

  // YouTube patterns (watch?v=, youtu.be/, shorts/, embed/)
  const ytMatch =
    trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,20})/) ||
    null;
  if (ytMatch?.[1]) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Vimeo pattern
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d{5,15})/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  return { type: 'direct', embedUrl: isSafeMediaUrl(trimmed) ? trimmed : '' };
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
