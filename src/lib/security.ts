const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const CONTROL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

const DANGEROUS_MARKUP_PATTERNS: RegExp[] = [
  /<\s*\/?\s*(script|iframe|object|embed|applet|base|form|meta|link|svg|style)\b/i,
  /\b(?:javascript|vbscript|file)\s*:/i,
  /data\s*:\s*(?:text\/html|image\/svg\+xml|application\/x-javascript)/i,
  /\bon(?:load|error|click|mouseover|focus|mouseenter|submit|input|animationstart)\s*=/i,
];

const GAMBLING_PHRASE_PATTERNS: RegExp[] = [
  /\bjudi\s*(?:online|bola|slot|togel|casino|poker|dadu)\b/i,
  /\bjudol\b/i,
  /\b(?:situs|link|agen|bandar|daftar|login|apk|server)\s+(?:slot|togel|judi|gacor|maxwin|casino|bola|poker)\b/i,
  /\b(?:slot|gacor)\s*(?:online|gacor|maxwin|terpercaya|resmi|hari\s*ini|malam\s*ini|88|777|138|303|365)\b/i,
  /\bslot\s*88\b/i,
  /\bslot\s*777\b/i,
  /\bmaxwin\b/i,
  /\bbocoran\s*(?:rtp|slot|pola)\b/i,
  /\brtp\s*(?:live|slot|gacor|tertinggi)\b/i,
  /\b(?:pola|jam)\s+gacor\b/i,
  /\btogel\s*(?:online|hongkong|singapore|sydney|macau|hk|sgp|sdy)\b/i,
  /\btoto\s*(?:macau|hk|sgp|sdy|gelap)\b/i,
  /\b(?:hk|sgp|sdy)\s+pools\b/i,
  /\b(?:sbobet|ibcbet|maxbet|m88|w88)\b/i,
  /\b(?:pragmatic\s*play|pg\s*soft|habanero\s*slot|joker123|spadegaming|microgaming\s*slot)\b/i,
  /\b(?:gates\s+of\s+olympus|kakek\s+zeus|sweet\s+bonanza|mahjong\s+ways|starlight\s+princess|spaceman\s+slot)\b/i,
  /\b(?:casino|kasino)\s*online\b/i,
  /\b(?:poker|dominoqq|bandarqq|idn\s*poker|pkv\s*games)\b/i,
  /\btaruhan\s*(?:bola|online|uang\s*asli)\b/i,
  /\b(?:deposit|depo)\s*(?:pulsa|dana|ovo|gopay|qris)\s*(?:tanpa\s*potongan|minimal\s*\d+)\b/i,
  /\b(?:bonus\s+new\s+member|garansi\s+kekalahan|anti\s+rungkad)\b/i,
  /\b(?:scatter\s+hitam|spin\s+gratis\s+slot|beli\s+freespin)\b/i,
];

const GAMBLING_URL_TOKENS: RegExp[] = [
  /(?:judol|slotgacor|slot88|slot777|maxwin|togel|sbobet|dominoqq|idnpoker|rtpslot|casinogacor|pragmaticplay|bandartogel|situsgacor|linkgacor)/i,
];

const IMAGE_MIME_EXT: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
};

const VIDEO_MIME_EXT: Record<string, string[]> = {
  'video/mp4': ['.mp4'],
  'video/webm': ['.webm'],
  'video/ogg': ['.ogv', '.ogg'],
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_MEDIA_URLS_PER_PAGE = 20;
const MAX_URL_LENGTH = 2048;

const DEFAULT_MAX_FIELD_LEN = 500;
const FIELD_MAX_LENGTHS: Record<string, number> = {
  'Judul Majalah': 200,
  'Label Edisi': 80,
  Kategori: 80,
  Tagline: 300,
  Deskripsi: 2000,
  'Pemimpin Redaksi': 160,
  Rubrik: 80,
  'Judul Halaman': 220,
  Subjudul: 400,
  Penulis: 160,
  'Isi Konten': 50000,
  Kutipan: 1000,
  'Keterangan Media': 500,
};

export function stripInvisibleChars(input: string): string {
  return input.replace(ZERO_WIDTH_REGEX, '').replace(CONTROL_CHARS_REGEX, '');
}

function normalizeObfuscatedText(input: string): string {
  const cleaned = stripInvisibleChars(input).toLowerCase();
  const deLeeted = cleaned
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');
  return deLeeted.replace(/[_.*~|-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function isPrivateOrIpHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  // Reject raw IPv4 or IPv6 literals (prevents SSRF / internal network probing)
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    return true;
  }
  return false;
}

export function detectUnsafeContent(input: string): string | null {
  if (!input) return null;
  const cleaned = stripInvisibleChars(input);

  for (const pattern of DANGEROUS_MARKUP_PATTERNS) {
    if (pattern.test(cleaned)) {
      return 'Konten mengandung tag HTML/skrip berbahaya yang tidak diizinkan.';
    }
  }

  const normalized = normalizeObfuscatedText(cleaned);
  for (const pattern of GAMBLING_PHRASE_PATTERNS) {
    if (pattern.test(cleaned) || pattern.test(normalized)) {
      return 'Konten terdeteksi mengandung kata kunci/tautan promosi judi online dan diblokir otomatis.';
    }
  }

  return null;
}

export function sanitizeDisplayText(input: string, fallback = ''): string {
  const cleaned = stripInvisibleChars(input || '').trim();
  if (!cleaned) return fallback;
  if (detectUnsafeContent(cleaned)) return fallback;
  return cleaned;
}

export function isSafeMediaUrl(rawUrl: string): boolean {
  const trimmed = stripInvisibleChars(rawUrl || '').trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return false;
  if (detectUnsafeContent(trimmed)) return false;

  for (const tokenPattern of GAMBLING_URL_TOKENS) {
    if (tokenPattern.test(trimmed)) return false;
  }

  // Safe local static seed path
  if (trimmed.startsWith('/seed/')) {
    return /^\/seed\/[a-zA-Z0-9._-]+$/.test(trimmed) && !trimmed.includes('..');
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isPrivateOrIpHostname(parsed.hostname)) return false;

    const hostAndPath = `${parsed.hostname}${parsed.pathname}${parsed.search}`.toLowerCase();
    for (const tokenPattern of GAMBLING_URL_TOKENS) {
      if (tokenPattern.test(hostAndPath)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeMediaUrls(urls: string[]): string[] {
  return urls
    .slice(0, MAX_MEDIA_URLS_PER_PAGE)
    .map((u) => stripInvisibleChars(String(u || '')).trim())
    .filter(isSafeMediaUrl);
}

export function sanitizeAccentColor(color: string | undefined, fallback = '#0F4C3A'): string {
  const trimmed = (color || '').trim();
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeSlug(slug: string): string {
  const cleaned = stripInvisibleChars(slug || '').trim().toLowerCase();
  if (cleaned.length > 160) return '';
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) {
    return cleaned;
  }
  return '';
}

export function assertPositiveIntId(value: unknown, label = 'ID'): number {
  const num = Number(value);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new Error(`${label} tidak valid.`);
  }
  return num;
}

export function assertSafeEditorialFields(fields: Record<string, string | undefined>): void {
  for (const [label, value] of Object.entries(fields)) {
    if (!value) continue;
    const cleaned = stripInvisibleChars(value);
    const maxLen = FIELD_MAX_LENGTHS[label] ?? DEFAULT_MAX_FIELD_LEN;
    if (cleaned.length > maxLen) {
      throw new Error(`Panjang "${label}" melebihi batas maksimal ${maxLen.toLocaleString('id-ID')} karakter.`);
    }
    const reason = detectUnsafeContent(cleaned);
    if (reason) {
      throw new Error(`Validasi keamanan gagal pada "${label}": ${reason}`);
    }
  }
}

export function assertSafeMediaUrlList(urls: string[], fieldLabel = 'URL media'): string[] {
  if (urls.length > MAX_MEDIA_URLS_PER_PAGE) {
    throw new Error(`${fieldLabel} maksimal ${MAX_MEDIA_URLS_PER_PAGE} tautan per halaman.`);
  }
  const cleaned: string[] = [];
  for (const raw of urls) {
    const trimmed = stripInvisibleChars(String(raw || '')).trim();
    if (!trimmed) continue;
    if (!isSafeMediaUrl(trimmed)) {
      throw new Error(
        `${fieldLabel} tidak valid atau diblokir. Gunakan URL HTTPS publik yang aman atau file hasil unggahan Studio Redaksi.`
      );
    }
    cleaned.push(trimmed);
  }
  return cleaned;
}

export function generateSecureHex(byteLength = 8): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Web Crypto API tidak tersedia untuk membuat token acak yang aman.');
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function validateUploadFile(file: File): { kind: 'image' | 'video'; safeName: string } {
  const rawName = stripInvisibleChars(file.name || '').trim();
  const lowerName = rawName.toLowerCase();

  // Block path traversal or double/executable extensions disguised as media
  if (
    rawName.includes('..') ||
    rawName.includes('/') ||
    rawName.includes('\\') ||
    /\.(?:html?|php\d*|phtml|js|mjs|cjs|ts|svg|xml|exe|sh|bat|cmd|asp|aspx|jsp)\b/i.test(lowerName)
  ) {
    throw new Error(`Format nama file "${rawName}" tidak diizinkan demi keamanan.`);
  }

  const isImage = Object.prototype.hasOwnProperty.call(IMAGE_MIME_EXT, file.type);
  const isVideo = Object.prototype.hasOwnProperty.call(VIDEO_MIME_EXT, file.type);

  if (!isImage && !isVideo) {
    throw new Error(
      `Tipe file "${file.type || rawName}" tidak didukung. Hanya gambar (JPG, PNG, WEBP, GIF) dan video (MP4, WEBM, OGG) yang diizinkan.`
    );
  }

  const allowedExts = isImage ? IMAGE_MIME_EXT[file.type] : VIDEO_MIME_EXT[file.type];
  const hasValidExt = allowedExts.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    throw new Error(`Ekstensi file "${rawName}" tidak sesuai dengan tipe konten (${file.type}).`);
  }

  if (file.size <= 0) {
    throw new Error(`File "${rawName}" kosong atau rusak.`);
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    throw new Error(`Ukuran gambar "${rawName}" melebihi batas maksimal 10 MB.`);
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error(`Ukuran video "${rawName}" melebihi batas maksimal 50 MB.`);
  }

  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  return { kind: isImage ? 'image' : 'video', safeName };
}

function startsWithBytes(buf: Uint8Array, sig: number[], offset = 0): boolean {
  if (buf.length < offset + sig.length) return false;
  return sig.every((byte, idx) => buf[offset + idx] === byte);
}

export async function validateFileMagicBytes(file: File): Promise<void> {
  if (typeof file.slice !== 'function') return;
  const headerSlice = file.slice(0, 512);
  const buffer = new Uint8Array(await headerSlice.arrayBuffer());
  if (buffer.length < 4) {
    throw new Error(`Isi file "${file.name}" terlalu pendek atau tidak valid.`);
  }

  // Reject disguised text/markup payloads (HTML/SVG/PHP/JS) even if MIME/extension was spoofed
  const asciiPrefix = new TextDecoder('utf-8', { fatal: false })
    .decode(buffer)
    .trimStart()
    .toLowerCase();
  if (
    asciiPrefix.startsWith('<!doctype') ||
    asciiPrefix.startsWith('<html') ||
    asciiPrefix.startsWith('<script') ||
    asciiPrefix.startsWith('<svg') ||
    asciiPrefix.startsWith('<?php') ||
    asciiPrefix.startsWith('<?xml')
  ) {
    throw new Error(`Isi file "${file.name}" terdeteksi sebagai skrip/markup dan ditolak.`);
  }

  let validSignature = false;
  switch (file.type) {
    case 'image/jpeg':
      validSignature = startsWithBytes(buffer, [0xff, 0xd8, 0xff]);
      break;
    case 'image/png':
      validSignature = startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      break;
    case 'image/gif':
      validSignature = startsWithBytes(buffer, [0x47, 0x49, 0x46, 0x38]);
      break;
    case 'image/webp':
      validSignature =
        startsWithBytes(buffer, [0x52, 0x49, 0x46, 0x46]) &&
        startsWithBytes(buffer, [0x57, 0x45, 0x42, 0x50], 8);
      break;
    case 'video/mp4':
      validSignature = startsWithBytes(buffer, [0x66, 0x74, 0x79, 0x70], 4);
      break;
    case 'video/webm':
      validSignature = startsWithBytes(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
      break;
    case 'video/ogg':
      validSignature = startsWithBytes(buffer, [0x4f, 0x67, 0x67, 0x53]);
      break;
    default:
      validSignature = false;
  }

  if (!validSignature) {
    throw new Error(
      `Signature biner file "${file.name}" tidak cocok dengan format ${file.type}. Unggahan dibatalkan.`
    );
  }
}

export function toSafePublicError(err: unknown, fallback: string): Error {
  if (!(err instanceof Error)) return new Error(fallback);
  const msg = err.message || '';

  // Allow intentional user-facing validation errors in Indonesian
  const safePrefixes = [
    'Validasi keamanan',
    'Panjang ',
    'URL ',
    'Format ',
    'Tipe file',
    'Ekstensi file',
    'Ukuran ',
    'File ',
    'Signature biner',
    'Judul majalah',
    'Edisi majalah',
    'Majalah tidak',
    'Halaman majalah',
    'Mode pratinjau',
    'Email atau kata sandi',
    'Konfigurasi Supabase',
    'ID ',
    'Tidak ada file',
  ];
  if (safePrefixes.some((prefix) => msg.startsWith(prefix))) {
    return err;
  }

  // Mask raw SQL / PostgREST / stack details from public or error UI (CWE-209)
  if (/row-level security|violates|constraint|pgrst|postgres|jwt|permission denied|relation/i.test(msg)) {
    return new Error(fallback);
  }

  return new Error(fallback);
}
