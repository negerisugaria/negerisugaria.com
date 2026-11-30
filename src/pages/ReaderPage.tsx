import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FlipboardReader } from '../components/FlipboardReader';
import { api } from '../lib/api';
import type { Magazine } from '../types';

export function ReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';

  const [magazine, setMagazine] = useState<Magazine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    api
      .getMagazineBySlug(slug, isPreview)
      .then((res) => setMagazine(res.magazine))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug, isPreview]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#16181D] text-stone-200">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-stone-700 border-t-emerald-400" />
        <p className="mt-4 font-mono-meta text-xs uppercase tracking-widest text-stone-400">
          Menyiapkan Flipboard Majalah...
        </p>
      </div>
    );
  }

  if (error || !magazine) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#16181D] px-4 text-center text-stone-100">
        <AlertCircle className="h-12 w-12 text-rose-400" />
        <h1 className="mt-4 font-serif-editorial text-2xl font-bold">
          {error || 'Majalah tidak ditemukan'}
        </h1>
        <Link
          to="/majalah"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#111315]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Rak Majalah</span>
        </Link>
      </div>
    );
  }

  return (
    <FlipboardReader
      magazine={magazine}
      isPreview={isPreview}
      backLink={isPreview ? `/admin/majalah/${magazine.id}` : '/majalah'}
      backLabel={isPreview ? 'Kembali ke Studio' : 'Rak Majalah'}
    />
  );
}
