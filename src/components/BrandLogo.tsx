interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'cover';
  showBadge?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-9',
  md: 'h-11 sm:h-12',
  lg: 'h-14',
};

export function BrandLogo({
  variant = 'light',
  showBadge = true,
  size = 'md',
}: BrandLogoProps) {
  const isLightSurface = variant === 'light';

  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-halomuria.jpg"
        alt="halomuria.com — Media Informasi Digital"
        className={`${SIZE_CLASSES[size]} w-auto rounded-xl object-contain shadow-sm ${
          isLightSurface ? 'ring-1 ring-black/10' : 'ring-1 ring-white/25'
        }`}
      />
      {showBadge && (
        <span
          className={`hidden rounded-full px-2.5 py-0.5 font-mono-meta text-[10px] font-semibold tracking-wider sm:inline-block ${
            isLightSurface
              ? 'bg-blue-50 text-[#0024D8] ring-1 ring-[#0024D8]/20'
              : 'bg-white/15 text-white backdrop-blur-xs'
          }`}
        >
          e-MAGAZINE
        </span>
      )}
    </div>
  );
}
