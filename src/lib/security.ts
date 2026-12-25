const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;

const DANGEROUS_MARKUP_PATTERNS: RegExp[] = [
  /<\s*\/?\s*(script|iframe|object|embed|applet|base|form|meta|link|svg)\b/i,
  /\b(?:javascript|vbscript)\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon(?:load|error|click|mouseover|focus|mouseenter|submit|input)\s*=/i,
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

export function stripInvisibleChars(input: string): string {
  return input.replace(ZERO_WIDTH_REGEX, '');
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
  if (!trimmed) return false;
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
  return urls.map((u) => stripInvisibleChars(String(u || '')).trim()).filter(isSafeMediaUrl);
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
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) {
    return cleaned;
  }
  return '';
}

export function assertSafeEditorialFields(fields: Record<string, string | undefined>): void {
  for (const [label, value] of Object.entries(fields)) {
    if (!value) continue;
    const reason = detectUnsafeContent(value);
    if (reason) {
      throw new Error(`Validasi keamanan gagal pada "${label}": ${reason}`);
    }
  }
}

export function assertSafeMediaUrlList(urls: string[], fieldLabel = 'URL media'): string[] {
  const cleaned: string[] = [];
  for (const raw of urls) {
    const trimmed = stripInvisibleChars(String(raw || '')).trim();
    if (!trimmed) continue;
    if (!isSafeMediaUrl(trimmed)) {
      throw new Error(
        `${fieldLabel} tidak valid atau diblokir (${trimmed}). Gunakan URL HTTPS yang aman atau file hasil unggahan Studio Redaksi.`
      );
    }
    cleaned.push(trimmed);
  }
  return cleaned;
}

export function validateUploadFile(file: File): { kind: 'image' | 'video'; safeName: string } {
  const rawName = stripInvisibleChars(file.name || '').trim();
  const lowerName = rawName.toLowerCase();

  // Block double/executable extensions disguised as media
  if (/\.(?:html?|php\d*|phtml|js|mjs|cjs|svg|xml|exe|sh|bat|cmd|asp|aspx|jsp)\b/i.test(lowerName)) {
    throw new Error(`Format file "${rawName}" tidak diizinkan demi keamanan.`);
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

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    throw new Error(`Ukuran gambar "${rawName}" melebihi batas maksimal 10 MB.`);
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error(`Ukuran video "${rawName}" melebihi batas maksimal 50 MB.`);
  }

  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return { kind: isImage ? 'image' : 'video', safeName };
}
