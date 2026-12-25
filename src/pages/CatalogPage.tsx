import { BookOpen, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Footer } from '../components/Footer';
import { MagazineCard } from '../components/MagazineCard';
import { Navbar } from '../components/Navbar';
import { api } from '../lib/api';
import type { Magazine } from '../types';

export function CatalogPage() {
  const [magazines, setMagazines] = useState<Magazine[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    api
      .getMagazines()
      .then((res) => setMagazines(res.magazines))
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(
    () => Array.from(new Set(magazines.map((m) => String(m.year)))).sort((a, b) => Number(b) - Number(a)),
    [magazines]
  );

  const categories = useMemo(
    () => Array.from(new Set(magazines.map((m) => m.category))).sort(),
    [magazines]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return magazines.filter((m) => {
      if (selectedYear !== 'all' && String(m.year) !== selectedYear) return false;
      if (selectedCategory !== 'all' && m.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.tagline.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.editionLabel.toLowerCase().includes(q)
      );
    });
  }, [magazines, query, selectedYear, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111315]">
      <Navbar />

      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="font-mono-meta text-xs font-semibold uppercase tracking-[0.22em] text-[#0024D8]">
            KATALOG HALOMURIA.COM
          </p>
          <h1 className="mt-1.5 font-serif-editorial text-4xl font-bold tracking-tight text-[#111315]">
            Rak Majalah &amp; Arsip Edisi
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">
            Temukan seluruh edisi e-Magazine &amp; Media Informasi Digital Halo Muria. Klik edisi apa pun
            untuk membaca halaman majalah dalam mode Flipboard interaktif.
          </p>

          {/* Search & Filters */}
          <div className="mt-8 grid gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-6">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul edisi, topik, atau kata kunci..."
                className="w-full rounded-xl border border-stone-300 bg-[#FAF8F4] py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-[#0F4C3A] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-[#FAF8F4] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A] focus:bg-white"
              >
                <option value="all">Semua Tahun</option>
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    Tahun {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-[#FAF8F4] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F4C3A] focus:bg-white"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[460px] animate-pulse rounded-2xl bg-stone-200/80" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-stone-400" />
            <h2 className="mt-3 font-serif-editorial text-2xl font-bold">Edisi tidak ditemukan</h2>
            <p className="mt-1 text-sm text-stone-500">
              Coba ubah kata kunci pencarian atau filter tahun/kategori.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((mag) => (
              <MagazineCard key={mag.id} magazine={mag} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
