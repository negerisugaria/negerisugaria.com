import type {
  AdminStats,
  AdminUser,
  HighlightItem,
  Magazine,
  MagazinePage,
  PageType,
  UploadedFile,
} from '../types';
import {
  assertPositiveIntId,
  assertSafeEditorialFields,
  assertSafeMediaUrlList,
  generateSecureHex,
  isSafeMediaUrl,
  sanitizeAccentColor,
  sanitizeDisplayText,
  sanitizeMediaUrls,
  sanitizeSlug,
  toSafePublicError,
  validateFileMagicBytes,
  validateUploadFile,
} from './security';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from './supabase';

function requireClient() {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      'Konfigurasi Supabase belum diisi. Lengkapi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.'
    );
  }
  return supabase;
}

interface RawPageRow {
  id: number;
  magazine_id: number;
  page_order: number;
  page_type: PageType;
  rubric: string;
  title: string;
  subtitle: string;
  author: string;
  layout_style: string;
  content: string;
  quote: string;
  media_urls: string[] | string | null;
  video_source: string;
  media_caption: string;
  created_at: string;
  updated_at: string;
}

interface RawMagazineRow {
  id: number;
  title: string;
  slug: string;
  edition_label: string;
  year: number;
  category: string;
  tagline: string;
  description: string;
  cover_image: string;
  accent_color: string;
  editor_in_chief: string;
  status: 'draft' | 'published';
  views: number;
  published_at: string;
  created_at: string;
  updated_at: string;
  magazine_pages?: RawPageRow[];
}

function parseMediaUrls(raw: string[] | string | null | undefined): string[] {
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapPage(row: RawPageRow): MagazinePage {
  return {
    id: Number(row.id),
    magazineId: Number(row.magazine_id),
    pageOrder: Number(row.page_order),
    pageType: row.page_type,
    rubric: sanitizeDisplayText(row.rubric || '', 'RUBRIK'),
    title: sanitizeDisplayText(row.title, 'Halaman Editorial'),
    subtitle: sanitizeDisplayText(row.subtitle || ''),
    author: sanitizeDisplayText(row.author || ''),
    layoutStyle: row.layout_style || 'editorial',
    content: sanitizeDisplayText(row.content || ''),
    quote: sanitizeDisplayText(row.quote || ''),
    mediaUrls: sanitizeMediaUrls(parseMediaUrls(row.media_urls)),
    videoSource: row.video_source || '',
    mediaCaption: sanitizeDisplayText(row.media_caption || ''),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMagazine(row: RawMagazineRow, includePages = false): Magazine {
  const rawPages = Array.isArray(row.magazine_pages) ? row.magazine_pages : [];
  const sortedPages = [...rawPages].sort((a, b) => a.page_order - b.page_order || a.id - b.id);
  const safeCover = isSafeMediaUrl(row.cover_image || '') ? row.cover_image : '/seed/cover-edisi-5.svg';

  return {
    id: Number(row.id),
    title: sanitizeDisplayText(row.title, 'Edisi Halo Muria'),
    slug: row.slug,
    editionLabel: sanitizeDisplayText(row.edition_label, 'EDISI'),
    year: Number(row.year),
    category: sanitizeDisplayText(row.category, 'Edisi Reguler'),
    tagline: sanitizeDisplayText(row.tagline || ''),
    description: sanitizeDisplayText(row.description || ''),
    coverImage: safeCover,
    accentColor: sanitizeAccentColor(row.accent_color, '#0F4C3A'),
    editorInChief: sanitizeDisplayText(row.editor_in_chief || ''),
    status: row.status,
    views: Number(row.views || 0),
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    pageCount: rawPages.length,
    articleCount: rawPages.filter((p) => p.page_type === 'article').length,
    photoCount: rawPages.filter((p) => p.page_type === 'photo').length,
    videoCount: rawPages.filter((p) => p.page_type === 'video').length,
    pages: includePages ? sortedPages.map(mapPage) : undefined,
  };
}

function makeSlug(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || `edisi-${Date.now()}`;
}

async function getUniqueSlug(title: string, excludeId?: number): Promise<string> {
  const client = requireClient();
  const base = makeSlug(title);
  let candidate = base;
  let counter = 2;

  while (true) {
    let query = client.from('magazines').select('id').eq('slug', candidate);
    if (excludeId !== undefined) {
      query = query.neq('id', excludeId);
    }
    const { data, error } = await query.maybeSingle();
    if (error) throw toSafePublicError(error, 'Gagal memuat sorotan artikel.');
    if (!data) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export const api = {
  // Public: list published magazines
  async getMagazines(params?: { q?: string; year?: string; category?: string }) {
    if (!isSupabaseConfigured) return { magazines: [] as Magazine[] };
    const client = requireClient();

    let query = client
      .from('magazines')
      .select('*, magazine_pages(id, page_type, page_order)')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .order('id', { ascending: false });

    if (params?.year && params.year !== 'all') {
      query = query.eq('year', Number(params.year));
    }
    if (params?.category && params.category !== 'all') {
      query = query.eq('category', params.category);
    }

    const { data, error } = await query;
    if (error) throw toSafePublicError(error, 'Gagal memuat daftar majalah.');

    let magazines = ((data ?? []) as RawMagazineRow[]).map((row) => mapMagazine(row, false));

    const q = params?.q?.trim().toLowerCase();
    if (q) {
      magazines = magazines.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.tagline.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.editionLabel.toLowerCase().includes(q)
      );
    }

    return { magazines };
  },

  // Public: highlights across published magazines
  async getHighlights() {
    if (!isSupabaseConfigured) return { highlights: [] as HighlightItem[] };
    const client = requireClient();

    const { data, error } = await client
      .from('magazine_pages')
      .select(
        '*, magazines!inner(id, title, slug, edition_label, accent_color, status, published_at)'
      )
      .eq('magazines.status', 'published')
      .order('id', { ascending: false })
      .limit(12);

    if (error) throw toSafePublicError(error, 'Gagal memuat sorotan artikel.');

    const rows = (data ?? []) as Array<
      RawPageRow & {
        magazines: {
          id: number;
          title: string;
          slug: string;
          edition_label: string;
          accent_color: string;
        };
      }
    >;

    const highlights: HighlightItem[] = rows.map((r) => ({
      id: Number(r.id),
      magazineId: Number(r.magazine_id),
      magazineTitle: sanitizeDisplayText(r.magazines.title, 'Edisi Halo Muria'),
      magazineSlug: r.magazines.slug,
      magazineEdition: sanitizeDisplayText(r.magazines.edition_label, 'EDISI'),
      magazineAccent: sanitizeAccentColor(r.magazines.accent_color, '#0F4C3A'),
      pageOrder: Number(r.page_order),
      pageType: r.page_type,
      rubric: sanitizeDisplayText(r.rubric, 'RUBRIK'),
      title: sanitizeDisplayText(r.title, 'Konten Editorial'),
      subtitle: sanitizeDisplayText(r.subtitle || ''),
      author: sanitizeDisplayText(r.author || ''),
      mediaUrls: sanitizeMediaUrls(parseMediaUrls(r.media_urls)),
      videoSource: r.video_source || '',
    }));

    return { highlights };
  },

  // Public (or admin preview): single magazine with ordered pages
  async getMagazineBySlug(slug: string, preview = false) {
    const cleanSlug = sanitizeSlug(slug);
    if (!cleanSlug) throw new Error('Format slug majalah tidak valid.');
    const client = requireClient();

    if (preview) {
      const { user } = await api.me();
      if (!user) {
        throw new Error('Mode pratinjau hanya tersedia untuk admin redaksi.');
      }
    }

    const { data, error } = await client
      .from('magazines')
      .select('*, magazine_pages(*)')
      .eq('slug', cleanSlug)
      .maybeSingle();

    if (error) throw toSafePublicError(error, 'Gagal memuat edisi majalah.');
    if (!data) throw new Error('Edisi majalah tidak ditemukan.');

    const row = data as RawMagazineRow;
    if (row.status !== 'published' && !preview) {
      throw new Error('Edisi majalah belum diterbitkan.');
    }

    if (row.status === 'published' && !preview) {
      void client.rpc('increment_magazine_views', { mag_id: row.id });
      row.views = Number(row.views || 0) + 1;
    }

    return { magazine: mapMagazine(row, true) };
  },

  // Auth (Supabase Auth)
  async login(email: string, password: string) {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      throw new Error('Email atau kata sandi admin salah.');
    }
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      throw new Error('Email atau kata sandi admin salah.');
    }
    if (!data.user) throw new Error('Gagal memverifikasi akun admin.');

    const user: AdminUser = {
      id: 1,
      name: (data.user.user_metadata?.name as string) || data.user.email || 'Admin Redaksi',
      email: data.user.email || email,
      role: 'admin',
    };
    return { user };
  },

  async logout() {
    if (!isSupabaseConfigured) return { ok: true };
    const client = requireClient();
    await client.auth.signOut();
    return { ok: true };
  },

  async me() {
    if (!isSupabaseConfigured) return { user: null as AdminUser | null };
    const client = requireClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return { user: null };

    const user: AdminUser = {
      id: 1,
      name: (data.user.user_metadata?.name as string) || data.user.email || 'Admin Redaksi',
      email: data.user.email || '',
      role: 'admin',
    };
    return { user };
  },

  // Admin: list all magazines + stats
  async getAdminMagazines() {
    const client = requireClient();
    const { data, error } = await client
      .from('magazines')
      .select('*, magazine_pages(id, page_type, page_order)')
      .order('updated_at', { ascending: false })
      .order('id', { ascending: false });

    if (error) throw toSafePublicError(error, 'Gagal memuat daftar majalah admin.');

    const magazines = ((data ?? []) as RawMagazineRow[]).map((row) => mapMagazine(row, false));

    const stats: AdminStats = {
      totalMagazines: magazines.length,
      publishedCount: magazines.filter((m) => m.status === 'published').length,
      draftCount: magazines.filter((m) => m.status === 'draft').length,
      totalPages: magazines.reduce((acc, m) => acc + (m.pageCount ?? 0), 0),
      totalArticles: magazines.reduce((acc, m) => acc + (m.articleCount ?? 0), 0),
      totalPhotos: magazines.reduce((acc, m) => acc + (m.photoCount ?? 0), 0),
      totalVideos: magazines.reduce((acc, m) => acc + (m.videoCount ?? 0), 0),
      totalViews: magazines.reduce((acc, m) => acc + m.views, 0),
    };

    return { magazines, stats };
  },

  async getAdminMagazine(id: number) {
    const safeId = assertPositiveIntId(id, 'ID majalah');
    const client = requireClient();
    const { data, error } = await client
      .from('magazines')
      .select('*, magazine_pages(*)')
      .eq('id', safeId)
      .maybeSingle();

    if (error) throw toSafePublicError(error, 'Gagal memuat detail majalah.');
    if (!data) throw new Error('Majalah tidak ditemukan.');
    return { magazine: mapMagazine(data as RawMagazineRow, true) };
  },

  async createMagazine(payload: Partial<Magazine>) {
    const client = requireClient();
    const title = String(payload.title ?? '').trim();
    const editionLabel = String(payload.editionLabel ?? '').trim();
    if (!title || !editionLabel) {
      throw new Error('Judul majalah dan label edisi wajib diisi.');
    }

    assertSafeEditorialFields({
      'Judul Majalah': title,
      'Label Edisi': editionLabel,
      Kategori: payload.category,
      Tagline: payload.tagline,
      Deskripsi: payload.description,
      'Pemimpin Redaksi': payload.editorInChief,
    });
    const [safeCover] = payload.coverImage
      ? assertSafeMediaUrlList([payload.coverImage], 'Sampul Majalah')
      : ['/seed/cover-edisi-5.svg'];

    const slug = await getUniqueSlug(title);
    const now = new Date().toISOString();

    const { data, error } = await client
      .from('magazines')
      .insert({
        title,
        slug,
        edition_label: editionLabel,
        year: Number(payload.year) || new Date().getFullYear(),
        category: payload.category || 'Edisi Reguler',
        tagline: payload.tagline || title,
        description: payload.description || payload.tagline || 'Edisi terbaru e-Magazine Halo Muria.',
        cover_image: safeCover || '/seed/cover-edisi-5.svg',
        accent_color: sanitizeAccentColor(payload.accentColor, '#0F4C3A'),
        editor_in_chief: payload.editorInChief || 'Tim Redaksi Halo Muria',
        status: payload.status === 'published' ? 'published' : 'draft',
        published_at: payload.publishedAt || now.slice(0, 10),
        updated_at: now,
      })
      .select('*, magazine_pages(*)')
      .single();

    if (error) throw toSafePublicError(error, 'Gagal membuat edisi majalah baru.');
    return { magazine: mapMagazine(data as RawMagazineRow, true) };
  },

  async updateMagazine(id: number, payload: Partial<Magazine>) {
    const safeId = assertPositiveIntId(id, 'ID majalah');
    const client = requireClient();
    const { magazine: existing } = await api.getAdminMagazine(safeId);

    assertSafeEditorialFields({
      'Judul Majalah': payload.title,
      'Label Edisi': payload.editionLabel,
      Kategori: payload.category,
      Tagline: payload.tagline,
      Deskripsi: payload.description,
      'Pemimpin Redaksi': payload.editorInChief,
    });
    const safeCover =
      payload.coverImage !== undefined
        ? assertSafeMediaUrlList([payload.coverImage], 'Sampul Majalah')[0] || existing.coverImage
        : existing.coverImage;

    const nextTitle = payload.title !== undefined ? payload.title.trim() : existing.title;
    const slug = nextTitle !== existing.title ? await getUniqueSlug(nextTitle, id) : existing.slug;
    const now = new Date().toISOString();

    const { data, error } = await client
      .from('magazines')
      .update({
        title: nextTitle,
        slug,
        edition_label: payload.editionLabel ?? existing.editionLabel,
        year: payload.year ?? existing.year,
        category: payload.category ?? existing.category,
        tagline: payload.tagline ?? existing.tagline,
        description: payload.description ?? existing.description,
        cover_image: safeCover,
        accent_color: sanitizeAccentColor(payload.accentColor ?? existing.accentColor, existing.accentColor),
        editor_in_chief: payload.editorInChief ?? existing.editorInChief,
        status: payload.status ?? existing.status,
        published_at: payload.publishedAt ?? existing.publishedAt,
        updated_at: now,
      })
      .eq('id', safeId)
      .select('*, magazine_pages(*)')
      .single();

    if (error) throw toSafePublicError(error, 'Gagal memperbarui edisi majalah.');
    return { magazine: mapMagazine(data as RawMagazineRow, true) };
  },

  async deleteMagazine(id: number) {
    const safeId = assertPositiveIntId(id, 'ID majalah');
    const client = requireClient();
    const { error } = await client.from('magazines').delete().eq('id', safeId);
    if (error) throw toSafePublicError(error, 'Gagal menghapus edisi majalah.');
    return { ok: true };
  },

  async reorderPages(magazineId: number, pageIds: number[]) {
    const safeMagId = assertPositiveIntId(magazineId, 'ID majalah');
    if (!Array.isArray(pageIds) || pageIds.length === 0 || pageIds.length > 200) {
      throw new Error('ID halaman untuk pengurutan tidak valid.');
    }
    const safePageIds = pageIds.map((pid) => assertPositiveIntId(pid, 'ID halaman'));
    if (new Set(safePageIds).size !== safePageIds.length) {
      throw new Error('ID halaman tidak boleh duplikat.');
    }

    const client = requireClient();
    const now = new Date().toISOString();

    await Promise.all(
      safePageIds.map((pageId, index) =>
        client
          .from('magazine_pages')
          .update({ page_order: index + 1, updated_at: now })
          .eq('id', pageId)
          .eq('magazine_id', safeMagId)
      )
    );
    await client.from('magazines').update({ updated_at: now }).eq('id', safeMagId);

    const { data, error } = await client
      .from('magazine_pages')
      .select('*')
      .eq('magazine_id', safeMagId)
      .order('page_order', { ascending: true });

    if (error) throw toSafePublicError(error, 'Gagal menyusun urutan halaman.');
    return { pages: ((data ?? []) as RawPageRow[]).map(mapPage) };
  },

  async createPage(
    magazineId: number,
    payload: {
      pageType: PageType;
      rubric: string;
      title: string;
      subtitle?: string;
      author?: string;
      layoutStyle?: string;
      content?: string;
      quote?: string;
      mediaUrls?: string[];
      videoSource?: string;
      mediaCaption?: string;
    }
  ) {
    const safeMagId = assertPositiveIntId(magazineId, 'ID majalah');
    assertSafeEditorialFields({
      Rubrik: payload.rubric,
      'Judul Halaman': payload.title,
      Subjudul: payload.subtitle,
      Penulis: payload.author,
      'Isi Konten': payload.content,
      Kutipan: payload.quote,
      'Keterangan Media': payload.mediaCaption,
    });
    const safeMediaUrls = assertSafeMediaUrlList(payload.mediaUrls ?? [], 'URL Media');

    const client = requireClient();
    const { data: existingPages } = await client
      .from('magazine_pages')
      .select('page_order')
      .eq('magazine_id', safeMagId)
      .order('page_order', { ascending: false })
      .limit(1);

    const maxOrder = existingPages?.[0]?.page_order ?? 0;
    const now = new Date().toISOString();

    const { data, error } = await client
      .from('magazine_pages')
      .insert({
        magazine_id: safeMagId,
        page_order: Number(maxOrder) + 1,
        page_type: payload.pageType,
        rubric: payload.rubric,
        title: payload.title,
        subtitle: payload.subtitle ?? '',
        author: payload.author ?? '',
        layout_style: payload.layoutStyle ?? 'editorial',
        content: payload.content ?? '',
        quote: payload.quote ?? '',
        media_urls: safeMediaUrls,
        video_source: payload.videoSource ?? '',
        media_caption: payload.mediaCaption ?? '',
        updated_at: now,
      })
      .select('*')
      .single();

    if (error) throw toSafePublicError(error, 'Gagal menyimpan halaman majalah.');
    await client.from('magazines').update({ updated_at: now }).eq('id', safeMagId);
    return { page: mapPage(data as RawPageRow) };
  },

  async updatePage(id: number, payload: Partial<MagazinePage>) {
    const safePageId = assertPositiveIntId(id, 'ID halaman');
    assertSafeEditorialFields({
      Rubrik: payload.rubric,
      'Judul Halaman': payload.title,
      Subjudul: payload.subtitle,
      Penulis: payload.author,
      'Isi Konten': payload.content,
      Kutipan: payload.quote,
      'Keterangan Media': payload.mediaCaption,
    });
    const safeMediaUrls =
      payload.mediaUrls !== undefined
        ? assertSafeMediaUrlList(payload.mediaUrls, 'URL Media')
        : undefined;

    const client = requireClient();
    const { data: existing, error: fetchErr } = await client
      .from('magazine_pages')
      .select('*')
      .eq('id', safePageId)
      .single();

    if (fetchErr || !existing) throw new Error('Halaman majalah tidak ditemukan.');
    const row = existing as RawPageRow;
    const now = new Date().toISOString();

    const { data, error } = await client
      .from('magazine_pages')
      .update({
        rubric: payload.rubric ?? row.rubric,
        title: payload.title ?? row.title,
        subtitle: payload.subtitle ?? row.subtitle,
        author: payload.author ?? row.author,
        layout_style: payload.layoutStyle ?? row.layout_style,
        content: payload.content ?? row.content,
        quote: payload.quote ?? row.quote,
        media_urls: safeMediaUrls ?? parseMediaUrls(row.media_urls),
        video_source: payload.videoSource ?? row.video_source,
        media_caption: payload.mediaCaption ?? row.media_caption,
        updated_at: now,
      })
      .eq('id', safePageId)
      .select('*')
      .single();

    if (error) throw toSafePublicError(error, 'Gagal memperbarui halaman majalah.');
    await client.from('magazines').update({ updated_at: now }).eq('id', row.magazine_id);
    return { page: mapPage(data as RawPageRow) };
  },

  async deletePage(id: number) {
    const safePageId = assertPositiveIntId(id, 'ID halaman');
    const client = requireClient();
    const { data: existing } = await client
      .from('magazine_pages')
      .select('magazine_id')
      .eq('id', safePageId)
      .maybeSingle();

    const { error } = await client.from('magazine_pages').delete().eq('id', safePageId);
    if (error) throw toSafePublicError(error, 'Gagal menghapus halaman majalah.');

    if (existing?.magazine_id) {
      const { data: remaining } = await client
        .from('magazine_pages')
        .select('id')
        .eq('magazine_id', existing.magazine_id)
        .order('page_order', { ascending: true });

      if (remaining && remaining.length > 0) {
        await api.reorderPages(
          Number(existing.magazine_id),
          remaining.map((r) => Number(r.id))
        );
      }
    }

    return { ok: true };
  },

  // Upload images & videos directly to Supabase Storage
  async uploadFiles(files: FileList | File[]): Promise<UploadedFile[]> {
    const client = requireClient();
    const list = Array.from(files);
    if (list.length === 0) throw new Error('Tidak ada file yang dipilih.');
    if (list.length > 10) throw new Error('Maksimal 10 file per unggahan.');

    const results: UploadedFile[] = [];

    for (const file of list) {
      const { kind, safeName } = validateUploadFile(file);
      await validateFileMagicBytes(file);
      const randomPart = generateSecureHex(8);
      const storagePath = `media/${Date.now()}-${randomPart}-${safeName}`;

      const { error } = await client.storage.from(STORAGE_BUCKET).upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

      if (error) {
        throw toSafePublicError(error, `Gagal mengunggah file "${safeName}".`);
      }

      const { data: urlData } = client.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
      results.push({
        url: urlData.publicUrl,
        originalName: file.name,
        mimetype: file.type,
        size: file.size,
        kind,
      });
    }

    return results;
  },
};
