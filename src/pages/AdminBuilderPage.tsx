import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Camera,
  CheckCircle2,
  Edit3,
  FileText,
  Film,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { isSafeMediaUrl } from '../lib/security';
import type { Magazine, MagazinePage, PageType } from '../types';

export function AdminBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [magazine, setMagazine] = useState<Magazine | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState('');

  // Active builder tab or editing page
  const [activeType, setActiveType] = useState<PageType>('article');
  const [editingPageId, setEditingPageId] = useState<number | null>(null);

  // Page form state
  const [rubric, setRubric] = useState('LAPORAN UTAMA');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [layoutStyle, setLayoutStyle] = useState('editorial');
  const [content, setContent] = useState('');
  const [quote, setQuote] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [videoSource, setVideoSource] = useState<'upload' | 'youtube' | 'vimeo' | ''>('upload');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoPosterInput, setVideoPosterInput] = useState('');
  const [mediaCaption, setMediaCaption] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  // Cover/metadata edit modal
  const [metaOpen, setMetaOpen] = useState(false);
  const [metaForm, setMetaForm] = useState({
    title: '',
    editionLabel: '',
    category: '',
    tagline: '',
    description: '',
    coverImage: '',
    accentColor: '#0F4C3A',
    editorInChief: '',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadMagazine = async () => {
    const numId = Number(id);
    if (!Number.isSafeInteger(numId) || numId <= 0) {
      navigate('/admin');
      return;
    }
    try {
      const me = await api.me();
      if (!me.user) {
        navigate('/admin/login');
        return;
      }
      const { magazine: mag } = await api.getAdminMagazine(numId);
      setMagazine(mag);
      setMetaForm({
        title: mag.title,
        editionLabel: mag.editionLabel,
        category: mag.category,
        tagline: mag.tagline,
        description: mag.description,
        coverImage: mag.coverImage,
        accentColor: mag.accentColor,
        editorInChief: mag.editorInChief,
      });
    } catch {
      navigate('/admin');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMagazine();
  }, [id]);

  const resetFormForType = (type: PageType) => {
    setEditingPageId(null);
    setActiveType(type);
    setTitle('');
    setSubtitle('');
    setAuthor('');
    setContent('');
    setQuote('');
    setMediaUrls([]);
    setMediaCaption('');
    setPhotoUrlInput('');
    setVideoUrlInput('');
    setVideoPosterInput('');
    if (type === 'article') {
      setRubric('LAPORAN UTAMA');
      setLayoutStyle('editorial');
      setVideoSource('');
    } else if (type === 'photo') {
      setRubric('GALERI LENSA');
      setLayoutStyle('gallery-grid');
      setVideoSource('');
    } else {
      setRubric('LIPUTAN VIDEO');
      setLayoutStyle('cinema');
      setVideoSource('upload');
    }
  };

  const startEditingPage = (page: MagazinePage) => {
    setEditingPageId(page.id);
    setActiveType(page.pageType);
    setRubric(page.rubric);
    setTitle(page.title);
    setSubtitle(page.subtitle);
    setAuthor(page.author);
    setLayoutStyle(page.layoutStyle);
    setContent(page.content);
    setQuote(page.quote);
    setMediaUrls(page.mediaUrls);
    setMediaCaption(page.mediaCaption);
    if (page.pageType === 'video') {
      setVideoUrlInput(page.mediaUrls[0] || '');
      setVideoPosterInput(page.mediaUrls[1] || '');
      setVideoSource((page.videoSource as 'upload' | 'youtube' | 'vimeo') || 'upload');
    } else {
      setVideoUrlInput('');
      setVideoPosterInput('');
      setVideoSource('');
    }
  };

  const handleUploadMedia = async (files: FileList | null, target: 'images' | 'video' | 'poster' | 'cover') => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await api.uploadFiles(files);
      if (target === 'cover' && uploaded[0]) {
        setMetaForm((prev) => ({ ...prev, coverImage: uploaded[0].url }));
      } else if (target === 'video' && uploaded[0]) {
        setVideoSource('upload');
        setVideoUrlInput(uploaded[0].url);
      } else if (target === 'poster' && uploaded[0]) {
        setVideoPosterInput(uploaded[0].url);
      } else if (target === 'images') {
        const urls = uploaded.map((f) => f.url);
        if (activeType === 'article') {
          setMediaUrls(urls.slice(0, 1));
        } else {
          setMediaUrls((prev) => [...prev, ...urls]);
        }
      }
      showToast('File media berhasil diunggah.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengunggah file.');
    } finally {
      setUploading(false);
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magazine) return;
    if (!title.trim()) {
      alert('Judul halaman wajib diisi.');
      return;
    }

    let finalMedia = mediaUrls;
    let finalVideoSource = '';

    if (activeType === 'video') {
      const vid = videoUrlInput.trim();
      if (!vid) {
        alert('Silakan unggah file video atau masukkan link YouTube/Vimeo.');
        return;
      }
      finalMedia = videoPosterInput.trim() ? [vid, videoPosterInput.trim()] : [vid];
      if (vid.includes('youtube.com') || vid.includes('youtu.be')) {
        finalVideoSource = 'youtube';
      } else if (vid.includes('vimeo.com')) {
        finalVideoSource = 'vimeo';
      } else {
        finalVideoSource = 'upload';
      }
    } else if (activeType === 'photo' && finalMedia.length === 0) {
      alert('Silakan unggah atau tambahkan minimal 1 foto.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        pageType: activeType,
        rubric: rubric.trim() || 'RUBRIK',
        title: title.trim(),
        subtitle: subtitle.trim(),
        author: author.trim(),
        layoutStyle,
        content: content.trim(),
        quote: quote.trim(),
        mediaUrls: finalMedia,
        videoSource: finalVideoSource,
        mediaCaption: mediaCaption.trim(),
      };

      if (editingPageId) {
        await api.updatePage(editingPageId, payload);
        showToast('Halaman majalah berhasil diperbarui.');
      } else {
        await api.createPage(magazine.id, payload);
        showToast('Halaman baru berhasil ditambahkan ke Flipboard!');
      }

      await loadMagazine();
      resetFormForType(activeType);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan halaman.');
    } finally {
      setSaving(false);
    }
  };

  const handleMovePage = async (index: number, direction: -1 | 1) => {
    if (!magazine?.pages) return;
    const target = index + direction;
    if (target < 0 || target >= magazine.pages.length) return;
    const copy = [...magazine.pages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const pageIds = copy.map((p) => p.id);
    try {
      await api.reorderPages(magazine.id, pageIds);
      await loadMagazine();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah urutan halaman.');
    }
  };

  const handleDeletePage = async (page: MagazinePage) => {
    if (!confirm(`Hapus halaman "${page.title}"?`)) return;
    try {
      await api.deletePage(page.id);
      if (editingPageId === page.id) {
        resetFormForType(activeType);
      }
      await loadMagazine();
      showToast('Halaman dihapus.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus halaman.');
    }
  };

  const handleTogglePublish = async () => {
    if (!magazine) return;
    try {
      const next = magazine.status === 'published' ? 'draft' : 'published';
      await api.updateMagazine(magazine.id, { status: next });
      await loadMagazine();
      showToast(next === 'published' ? 'Majalah diterbitkan ke publik!' : 'Majalah diubah menjadi Draft.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah status publikasi.');
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magazine) return;
    try {
      await api.updateMagazine(magazine.id, metaForm);
      setMetaOpen(false);
      await loadMagazine();
      showToast('Informasi sampul majalah diperbarui.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal memperbarui sampul majalah.');
    }
  };

  if (loading || !magazine) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-stone-300 border-t-[#0F4C3A]" />
      </div>
    );
  }

  const pages = magazine.pages ?? [];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111315]">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-meta text-[10px] font-semibold uppercase text-[#0F4C3A]">
                  {magazine.editionLabel}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-meta text-[10px] font-semibold uppercase ${
                    magazine.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {magazine.status === 'published' ? 'Terbit' : 'Draft'}
                </span>
              </div>
              <h1 className="line-clamp-1 font-serif-editorial text-lg font-bold">{magazine.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMetaOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Edit Sampul</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePublish}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                magazine.status === 'published'
                  ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{magazine.status === 'published' ? 'Jadikan Draft' : 'Terbitkan Edisi'}</span>
            </button>

            <Link
              to={`/baca/${magazine.slug}?preview=1`}
              className="inline-flex items-center gap-2 rounded-full bg-[#111315] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0F4C3A]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Output Flipboard</span>
            </Link>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-[#0F4C3A] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto grid max-w-7xl gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* LEFT: 3-Mode Content Creator (Artikel, Foto, Video) */}
        <section className="lg:col-span-7">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0F4C3A]">
                  {editingPageId ? 'EDIT HALAMAN MAJALAH' : 'TAMBAH KONTEN KE MAJALAH'}
                </p>
                <h2 className="font-serif-editorial text-2xl font-bold">
                  {editingPageId ? 'Perbarui Konten Halaman' : 'Pilih Jenis Konten'}
                </h2>
              </div>
              {editingPageId && (
                <button
                  type="button"
                  onClick={() => resetFormForType(activeType)}
                  className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100"
                >
                  + Buat Halaman Baru
                </button>
              )}
            </div>

            {/* 3 Primary Content Type Buttons */}
            {!editingPageId && (
              <div className="mt-5 grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => resetFormForType('article')}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                    activeType === 'article'
                      ? 'border-[#0F4C3A] bg-[#0F4C3A]/10 text-[#0F4C3A]'
                      : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-400'
                  }`}
                >
                  <FileText className="h-5 w-5" />
                  <span className="text-xs font-bold">1. Masukkan Artikel</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetFormForType('photo')}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                    activeType === 'photo'
                      ? 'border-amber-700 bg-amber-50 text-amber-900'
                      : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-400'
                  }`}
                >
                  <Camera className="h-5 w-5" />
                  <span className="text-xs font-bold">2. Masukkan Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetFormForType('video')}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition ${
                    activeType === 'video'
                      ? 'border-rose-700 bg-rose-50 text-rose-900'
                      : 'border-stone-200 bg-[#FAF8F4] text-stone-700 hover:border-stone-400'
                  }`}
                >
                  <Film className="h-5 w-5" />
                  <span className="text-xs font-bold">3. Masukkan Video</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSavePage} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Rubrik / Label *</label>
                  <input
                    type="text"
                    required
                    value={rubric}
                    onChange={(e) => setRubric(e.target.value)}
                    placeholder="LAPORAN UTAMA / GALERI LENSA"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    {activeType === 'article'
                      ? 'Penulis / Kelas'
                      : activeType === 'photo'
                      ? 'Fotografer / Ekskul'
                      : 'Kreator / Tim Video'}
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Contoh: Nadia Kusuma (XII IPA 1)"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">Judul Halaman *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    activeType === 'article'
                      ? 'Judul artikel utama...'
                      : activeType === 'photo'
                      ? 'Judul galeri / esai foto...'
                      : 'Judul liputan video...'
                  }
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">Subjudul / Ringkasan</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Keterangan singkat di bawah judul..."
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                />
              </div>

              {/* ARTICLE SPECIFIC FIELDS */}
              {activeType === 'article' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">Gaya Tata Letak</label>
                      <select
                        value={layoutStyle}
                        onChange={(e) => setLayoutStyle(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                      >
                        <option value="editorial">Editorial 2 Kolom + Drop Cap</option>
                        <option value="spotlight">Spotlight Bergambar</option>
                        <option value="feature">Feature Narasi</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Gambar Ilustrasi (Opsional)
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-stone-400 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:border-[#0F4C3A]">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploading ? 'Mengunggah...' : 'Upload Foto Artikel'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadMedia(e.target.files, 'images')}
                          />
                        </label>
                        {mediaUrls[0] && (
                          <button
                            type="button"
                            onClick={() => setMediaUrls([])}
                            className="text-xs font-semibold text-rose-600"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {mediaUrls[0] && (
                    <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-[#FAF8F4] p-2.5">
                      <img src={mediaUrls[0]} alt="Preview" className="h-14 w-20 rounded-lg object-cover" />
                      <input
                        type="text"
                        value={mediaCaption}
                        onChange={(e) => setMediaCaption(e.target.value)}
                        placeholder="Keterangan gambar (caption)..."
                        className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Kutipan Sorotan / Pull Quote (Opsional)
                    </label>
                    <input
                      type="text"
                      value={quote}
                      onChange={(e) => setQuote(e.target.value)}
                      placeholder="Kutipan inspiratif dari narasumber atau inti artikel..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Isi Artikel Lengkap *</label>
                    <textarea
                      rows={8}
                      required
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Tulis isi artikel di sini. Pisahkan paragraf dengan Enter..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                </>
              )}

              {/* PHOTO SPECIFIC FIELDS */}
              {activeType === 'photo' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Layout Galeri Foto</label>
                    <select
                      value={layoutStyle}
                      onChange={(e) => setLayoutStyle(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                    >
                      <option value="gallery-grid">Kolase Galeri (1-4 Foto)</option>
                      <option value="full-bleed">Foto Utama Besar (Full-Bleed)</option>
                    </select>
                  </div>

                  <div className="rounded-2xl border border-dashed border-amber-400 bg-amber-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-amber-950">Unggah Foto dari Perangkat</p>
                        <p className="text-[11px] text-amber-800">
                          Bisa pilih 1 atau hingga 4 foto sekaligus (JPG, PNG, WebP, SVG).
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white hover:bg-amber-900">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploading ? 'Mengunggah...' : 'Pilih Foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e.target.files, 'images')}
                        />
                      </label>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <input
                        type="url"
                        value={photoUrlInput}
                        onChange={(e) => setPhotoUrlInput(e.target.value)}
                        placeholder="Atau tempel URL foto (https://...)"
                        className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const candidate = photoUrlInput.trim();
                          if (!candidate) return;
                          if (!isSafeMediaUrl(candidate)) {
                            alert('URL foto tidak valid atau diblokir. Gunakan tautan HTTPS yang aman.');
                            return;
                          }
                          setMediaUrls((prev) => [...prev, candidate]);
                          setPhotoUrlInput('');
                        }}
                        className="rounded-xl bg-stone-800 px-3 py-2 text-xs font-semibold text-white"
                      >
                        + Tambah URL
                      </button>
                    </div>

                    {mediaUrls.length > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {mediaUrls.map((url, idx) => (
                          <div key={`${url}-${idx}`} className="group relative overflow-hidden rounded-xl border border-stone-300 bg-white">
                            <img src={url} alt={`Foto ${idx + 1}`} className="h-24 w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setMediaUrls((prev) => prev.filter((_, i) => i !== idx))}
                              className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-rose-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Caption Foto</label>
                    <input
                      type="text"
                      value={mediaCaption}
                      onChange={(e) => setMediaCaption(e.target.value)}
                      placeholder="Keterangan momen foto..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Narasi / Cerita di Balik Foto (Opsional)
                    </label>
                    <textarea
                      rows={3}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Cerita singkat mengenai foto kegiatan ini..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                </>
              )}

              {/* VIDEO SPECIFIC FIELDS */}
              {activeType === 'video' && (
                <>
                  <div className="rounded-2xl border border-dashed border-rose-300 bg-rose-50/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-rose-950">Upload File Video atau Link YouTube/Vimeo</p>
                        <p className="text-[11px] text-rose-800">
                          Mendukung upload MP4/WebM/MOV langsung (maks. 150MB) atau tautan YouTube/Vimeo.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploading ? 'Mengunggah Video...' : 'Upload Video (.mp4/.webm)'}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg,video/quicktime"
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e.target.files, 'video')}
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700">
                        URL Video (Otomatis terisi saat upload, atau tempel URL YouTube/Vimeo) *
                      </label>
                      <input
                        type="text"
                        required
                        value={videoUrlInput}
                        onChange={(e) => setVideoUrlInput(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... atau URL video Supabase Storage"
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs outline-none focus:border-rose-600"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-stone-600">
                        Poster Video (Opsional): {videoPosterInput ? 'Terpasang' : 'Default'}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-700">
                        <Upload className="h-3 w-3" />
                        <span>Upload Thumbnail Poster</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e.target.files, 'poster')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Caption Video</label>
                    <input
                      type="text"
                      value={mediaCaption}
                      onChange={(e) => setMediaCaption(e.target.value)}
                      placeholder="Contoh: Liputan tim ekskul sinematografi..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Sinopsis / Deskripsi Liputan</label>
                    <textarea
                      rows={3}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Deskripsi ringkas isi liputan video..."
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-4">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0F4C3A] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0B3B2E] disabled:opacity-60"
                >
                  {editingPageId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>
                    {saving
                      ? 'Menyimpan...'
                      : editingPageId
                      ? 'Simpan Perubahan Halaman'
                      : 'Tambahkan ke Halaman Majalah'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* RIGHT: Ordered Magazine Pages Structure */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                  STRUKTUR FLIPBOARD
                </p>
                <h2 className="font-serif-editorial text-xl font-bold">
                  Urutan Halaman ({pages.length} Konten)
                </h2>
              </div>
              <Link
                to={`/baca/${magazine.slug}?preview=1`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F4C3A]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Pratinjau</span>
              </Link>
            </div>

            <div className="mt-4 space-y-2.5">
              {/* Fixed Cover & TOC indicators */}
              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                <span className="font-semibold">Sampul Depan (Cover)</span>
                <span className="font-mono-meta text-[10px] uppercase">Otomatis</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                <span className="font-semibold">Daftar Isi Interaktif</span>
                <span className="font-mono-meta text-[10px] uppercase">Otomatis</span>
              </div>

              {pages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-xs text-stone-500">
                  Belum ada halaman konten. Gunakan formulir di sebelah kiri untuk memasukkan artikel, foto,
                  atau video.
                </div>
              ) : (
                pages.map((page, index) => {
                  const Icon =
                    page.pageType === 'article'
                      ? FileText
                      : page.pageType === 'photo'
                      ? Camera
                      : Film;
                  const typeLabel =
                    page.pageType === 'article'
                      ? 'Artikel'
                      : page.pageType === 'photo'
                      ? 'Foto'
                      : 'Video';
                  const pillClass =
                    page.pageType === 'article'
                      ? 'bg-emerald-100 text-emerald-800'
                      : page.pageType === 'photo'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-800';

                  return (
                    <div
                      key={page.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        editingPageId === page.id
                          ? 'border-[#0F4C3A] bg-[#0F4C3A]/5'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-meta text-[11px] font-bold text-stone-400">
                              #{index + 1}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-meta text-[10px] font-semibold uppercase ${pillClass}`}
                            >
                              <Icon className="h-3 w-3" />
                              {typeLabel}
                            </span>
                            <span className="truncate font-mono-meta text-[10px] text-stone-500">
                              {page.rubric}
                            </span>
                          </div>
                          <h3 className="mt-1 line-clamp-1 font-serif-editorial text-sm font-bold text-[#111315]">
                            {page.title}
                          </h3>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMovePage(index, -1)}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                            title="Naikkan"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === pages.length - 1}
                            onClick={() => handleMovePage(index, 1)}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                            title="Turunkan"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditingPage(page)}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-700 hover:bg-stone-100"
                            title="Edit Halaman"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePage(page)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Hapus Halaman"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                <span className="font-semibold">Sampul Belakang (Back Cover)</span>
                <span className="font-mono-meta text-[10px] uppercase">Otomatis</span>
              </div>
            </div>

            <Link
              to={`/baca/${magazine.slug}?preview=1`}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F4C3A] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0B3B2E]"
            >
              <BookOpen className="h-4 w-4" />
              <span>Buka Halaman Majalah di Flipboard →</span>
            </Link>
          </div>
        </aside>
      </main>

      {/* Edit Metadata / Cover Modal */}
      {metaOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="magazine-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-serif-editorial text-xl font-bold">Edit Sampul &amp; Informasi Edisi</h2>
              <button
                type="button"
                onClick={() => setMetaOpen(false)}
                className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMeta} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Judul Majalah</label>
                <input
                  type="text"
                  required
                  value={metaForm.title}
                  onChange={(e) => setMetaForm({ ...metaForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Label Edisi</label>
                  <input
                    type="text"
                    required
                    value={metaForm.editionLabel}
                    onChange={(e) => setMetaForm({ ...metaForm, editionLabel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Warna Aksen</label>
                  <input
                    type="color"
                    value={metaForm.accentColor}
                    onChange={(e) => setMetaForm({ ...metaForm, accentColor: e.target.value })}
                    className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-stone-300"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Tagline</label>
                <input
                  type="text"
                  value={metaForm.tagline}
                  onChange={(e) => setMetaForm({ ...metaForm, tagline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Deskripsi</label>
                <textarea
                  rows={2}
                  value={metaForm.description}
                  onChange={(e) => setMetaForm({ ...metaForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Pemimpin Redaksi</label>
                <input
                  type="text"
                  value={metaForm.editorInChief}
                  onChange={(e) => setMetaForm({ ...metaForm, editorInChief: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Gambar Cover</label>
                <div className="mt-1.5 flex items-center gap-3">
                  <img
                    src={metaForm.coverImage}
                    alt="Cover"
                    className="h-16 w-12 rounded-lg border border-stone-300 object-cover"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-stone-400 px-3.5 py-2 text-xs font-semibold">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Ganti Cover</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadMedia(e.target.files, 'cover')}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-stone-200 pt-3">
                <button
                  type="button"
                  onClick={() => setMetaOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F4C3A] px-5 py-2 text-xs font-bold text-white"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
