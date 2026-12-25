import {
  BookOpen,
  Camera,
  Edit3,
  Eye,
  FileText,
  Film,
  Globe,
  LogOut,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { api } from '../lib/api';
import { formatDateId } from '../lib/media';
import type { AdminStats, AdminUser, Magazine } from '../types';

const PRESET_COVERS = [
  '/seed/cover-edisi-5.svg',
  '/seed/cover-edisi-4.svg',
  '/seed/cover-edisi-3.svg',
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [magazines, setMagazines] = useState<Magazine[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [form, setForm] = useState({
    title: '',
    editionLabel: 'EDISI 06 / DES 2026',
    year: new Date().getFullYear(),
    category: 'Edisi Reguler',
    tagline: '',
    description: '',
    coverImage: PRESET_COVERS[0],
    accentColor: '#0F4C3A',
    editorInChief: 'Tim Redaksi Jurnalistik Sekolah',
    publishedAt: new Date().toISOString().slice(0, 10),
    status: 'draft' as 'draft' | 'published',
  });

  const loadData = async () => {
    try {
      const me = await api.me();
      if (!me.user) {
        navigate('/admin/login');
        return;
      }
      setAdmin(me.user);
      const data = await api.getAdminMagazines();
      setMagazines(data.magazines);
      setStats(data.stats);
    } catch {
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = async () => {
    await api.logout();
    navigate('/admin/login');
  };

  const handleCoverUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingCover(true);
    try {
      const uploaded = await api.uploadFiles(files);
      if (uploaded[0]) {
        setForm((prev) => ({ ...prev, coverImage: uploaded[0].url }));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal upload cover');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCreateMagazine = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { magazine } = await api.createMagazine(form);
      setCreateOpen(false);
      navigate(`/admin/majalah/${magazine.id}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat majalah.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (mag: Magazine) => {
    try {
      const nextStatus = mag.status === 'published' ? 'draft' : 'published';
      await api.updateMagazine(mag.id, { status: nextStatus });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengubah status majalah.');
    }
  };

  const handleDelete = async (mag: Magazine) => {
    if (!confirm(`Hapus edisi "${mag.title}" beserta seluruh halamannya?`)) return;
    try {
      await api.deleteMagazine(mag.id);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus majalah.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-stone-300 border-t-[#0F4C3A]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111315]">
      {/* Admin Header */}
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo variant="light" showBadge={false} size="md" />
            <div>
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[#0024D8]">
                DASHBOARD ADMIN REDAKSI • HALOMURIA.COM
              </p>
              <h1 className="font-serif-editorial text-xl font-bold">
                Studio Media Informasi Digital &amp; e-Magazine
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-stone-600 sm:inline">
              Masuk sebagai <strong>{admin?.name}</strong>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Lihat Website Publik</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Stats Row */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                Total Edisi
              </p>
              <p className="mt-1 font-serif-editorial text-3xl font-bold">{stats.totalMagazines}</p>
              <p className="mt-1 text-[11px] text-stone-500">
                {stats.publishedCount} Terbit • {stats.draftCount} Draft
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                <FileText className="h-3.5 w-3.5 text-[#0F4C3A]" />
                Artikel
              </p>
              <p className="mt-1 font-serif-editorial text-3xl font-bold">{stats.totalArticles}</p>
              <p className="mt-1 text-[11px] text-stone-500">Halaman artikel</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                <Camera className="h-3.5 w-3.5 text-amber-600" />
                Foto
              </p>
              <p className="mt-1 font-serif-editorial text-3xl font-bold">{stats.totalPhotos}</p>
              <p className="mt-1 text-[11px] text-stone-500">Halaman galeri foto</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <p className="flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                <Film className="h-3.5 w-3.5 text-rose-600" />
                Video
              </p>
              <p className="mt-1 font-serif-editorial text-3xl font-bold">{stats.totalVideos}</p>
              <p className="mt-1 text-[11px] text-stone-500">Halaman video</p>
            </div>
            <div className="col-span-2 rounded-2xl border border-stone-200 bg-white p-4 sm:col-span-1">
              <p className="flex items-center gap-1.5 font-mono-meta text-[10px] uppercase tracking-wider text-stone-500">
                <Eye className="h-3.5 w-3.5 text-blue-600" />
                Pembaca
              </p>
              <p className="mt-1 font-serif-editorial text-3xl font-bold">
                {stats.totalViews.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-[11px] text-stone-500">Total kunjungan</p>
            </div>
          </div>
        )}

        {/* Action Header */}
        <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif-editorial text-2xl font-bold">Daftar Edisi Majalah</h2>
            <p className="text-sm text-stone-600">
              Buat edisi baru atau klik <strong>Kelola Konten</strong> untuk menambahkan artikel, foto, dan video.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F4C3A] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0B3B2E]"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Majalah Baru</span>
          </button>
        </div>

        {/* Editions List */}
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {magazines.map((mag) => (
            <div
              key={mag.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs"
            >
              <div className="flex gap-4 p-4">
                <img
                  src={mag.coverImage}
                  alt={mag.title}
                  className="h-32 w-24 shrink-0 rounded-xl border border-stone-200 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-meta text-[10px] font-semibold uppercase text-stone-500">
                      {mag.editionLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(mag)}
                      className={`rounded-full px-2.5 py-0.5 font-mono-meta text-[10px] font-semibold uppercase ${
                        mag.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                      title="Klik untuk ubah status Terbit / Draft"
                    >
                      {mag.status === 'published' ? 'Terbit' : 'Draft'}
                    </button>
                  </div>
                  <h3 className="mt-1 line-clamp-2 font-serif-editorial text-lg font-bold leading-snug">
                    {mag.title}
                  </h3>
                  <p className="mt-1 text-xs text-stone-500">{formatDateId(mag.publishedAt)}</p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-medium text-stone-600">
                    <span className="rounded bg-stone-100 px-2 py-0.5">
                      {mag.articleCount ?? 0} Artikel
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5">
                      {mag.photoCount ?? 0} Foto
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5">
                      {mag.videoCount ?? 0} Video
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/70 px-4 py-3">
                <Link
                  to={`/admin/majalah/${mag.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0F4C3A]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Kelola Konten</span>
                </Link>

                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/baca/${mag.slug}?preview=1`}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#0F4C3A] hover:text-[#0F4C3A]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Flipboard</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(mag)}
                    className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Hapus Majalah"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Create Magazine Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="magazine-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[#0F4C3A]">
                  EDISI BARU
                </p>
                <h2 className="font-serif-editorial text-2xl font-bold">Buat Edisi Majalah</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full p-2 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMagazine} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700">Judul Majalah *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Inovasi Sains & Seni Pelajar"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">Label Edisi *</label>
                  <input
                    type="text"
                    required
                    value={form.editionLabel}
                    onChange={(e) => setForm({ ...form, editionLabel: e.target.value })}
                    placeholder="EDISI 06 / DES 2026"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  >
                    <option value="Edisi Reguler">Edisi Reguler</option>
                    <option value="Sains & Inovasi">Sains &amp; Inovasi</option>
                    <option value="Seni & Literasi">Seni &amp; Literasi</option>
                    <option value="Kaleidoskop">Kaleidoskop</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">Tahun</label>
                  <input
                    type="number"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">Warna Aksen</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-lg border border-stone-300"
                    />
                    <span className="font-mono-meta text-xs text-stone-500">{form.accentColor}</span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700">Tagline Sampul</label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    placeholder="Subjudul singkat yang tampil di sampul depan"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700">Deskripsi Singkat</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Ringkasan isi majalah..."
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700">Sampul Majalah (Cover)</label>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {PRESET_COVERS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setForm({ ...form, coverImage: c })}
                        className={`overflow-hidden rounded-lg border-2 ${
                          form.coverImage === c ? 'border-[#0F4C3A]' : 'border-transparent'
                        }`}
                      >
                        <img src={c} alt="Preset cover" className="h-16 w-12 object-cover" />
                      </button>
                    ))}
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-stone-400 px-4 py-3 text-xs font-semibold text-stone-700 hover:border-[#0F4C3A]">
                      <Upload className="h-4 w-4" />
                      <span>{uploadingCover ? 'Mengunggah...' : 'Upload Gambar Cover'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleCoverUpload(e.target.files)}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#0F4C3A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0B3B2E] disabled:opacity-60"
                >
                  {creating ? 'Menyimpan...' : 'Buat & Susun Halaman →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
