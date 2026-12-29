import { useState } from 'react';
import { resolveDemoArtwork } from '../../assets/demoArtwork';
import type { Movie, MovieArtworkTheme } from '../../types';

function PosterMotif({ theme }: { theme: MovieArtworkTheme }) {
  const stroke = theme.accent;
  switch (theme.motif) {
    case 'river':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="150" cy="145" r="56" fill={stroke} fillOpacity="0.18" />
          <path d="M-20 265 Q80 230 160 260 T320 250" stroke={stroke} strokeWidth="1.5" fill="none" />
          <path d="M-20 295 Q95 270 185 300 T320 285" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" fill="none" />
          <path d="M-20 330 Q100 305 200 335 T320 320" stroke={stroke} strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
          <path d="M125 256 L175 256 L166 264 L134 264 Z" fill="#090909" fillOpacity="0.7" />
        </svg>
      );
    case 'noir':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <line x1="60" y1="0" x2="140" y2="420" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="1" />
          <line x1="240" y1="0" x2="160" y2="420" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="1" />
          <rect x="0" y="210" width="300" height="2" fill={stroke} fillOpacity="0.55" />
          <circle cx="150" cy="160" r="90" fill="none" stroke={stroke} strokeOpacity="0.28" strokeWidth="1" />
          <line x1="40" y1="30" x2="260" y2="390" stroke={stroke} strokeOpacity="0.22" strokeWidth="1.5" />
        </svg>
      );
    case 'fort':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M70 420 V210 Q150 100 230 210 V420" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M105 420 V235 Q150 155 195 235 V420" fill="none" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.2" />
          <line x1="30" y1="100" x2="270" y2="100" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      );
    case 'lantern':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="150" cy="145" r="24" fill={stroke} fillOpacity="0.28" />
          <circle cx="150" cy="145" r="64" fill="none" stroke={stroke} strokeOpacity="0.25" strokeWidth="1" />
          <circle cx="150" cy="145" r="108" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
          <line x1="150" y1="0" x2="150" y2="120" stroke={stroke} strokeOpacity="0.45" strokeWidth="1" />
        </svg>
      );
    case 'fog':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect x="20" y="95" width="260" height="1" fill={stroke} fillOpacity="0.4" />
          <rect x="40" y="135" width="220" height="1" fill="#ffffff" strokeOpacity="0.2" fillOpacity="0.15" />
          <circle cx="150" cy="175" r="78" fill={stroke} fillOpacity="0.12" />
          <path d="M0 320 L95 220 L180 285 L240 235 L300 295 V420 H0 Z" fill="#090909" fillOpacity="0.55" />
        </svg>
      );
    case 'prism':
      return (
        <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <polygon points="150,70 250,260 50,260" fill="none" stroke={stroke} strokeWidth="1.5" />
          <polygon points="150,110 220,245 80,245" fill={stroke} fillOpacity="0.1" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
          <line x1="150" y1="70" x2="150" y2="380" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
        </svg>
      );
    case 'horizon':
    default:
      return (
        <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M0 245 Q150 180 300 245" stroke={stroke} strokeWidth="1.6" fill="none" />
          <circle cx="150" cy="160" r="46" fill={stroke} fillOpacity="0.18" />
          <line x1="0" y1="265" x2="300" y2="265" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="0" y1="295" x2="300" y2="295" stroke={stroke} strokeOpacity="0.28" strokeWidth="1" />
        </svg>
      );
  }
}

interface MovieArtworkProps {
  movie: Movie;
  variant: 'poster' | 'backdrop';
  className?: string;
}

export function MovieArtwork({ movie, variant, className = '' }: MovieArtworkProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = variant === 'backdrop' ? movie.backdrop : movie.poster;
  const src = resolveDemoArtwork(movie.id, variant, rawSrc, movie.isDemoContent);
  const hasPhoto = Boolean(src) && failedSrc !== src;
  const theme = movie.artworkTheme;
  const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');

  if (hasPhoto) {
    return (
      <div
        className={`relative overflow-hidden bg-[#171717] ${className}`}
        style={{
          background: `linear-gradient(155deg, ${theme.from}, ${theme.via}, ${theme.to})`,
        }}
      >
        <img
          src={src}
          alt={`${displayTitle} ${variant}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
          style={{
            objectPosition: theme.objectPosition || 'center center',
            filter: theme.imageFilter,
          }}
        />
        {variant === 'poster' && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
        )}
      </div>
    );
  }

  // Bespoke typographic cinema poster / backdrop fallback (never a broken box)
  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(110% 80% at 50% 25%, ${theme.from} 0%, ${theme.via} 52%, ${theme.to} 100%)`,
      }}
      role="img"
      aria-label={`${displayTitle} artwork`}
    >
      <PosterMotif theme={theme} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20" />
      {variant === 'poster' && (
        <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
          <div className="flex items-center justify-end text-[10px] tracking-[0.12em] uppercase text-white/60 font-medium">
            <span className="tabular-nums">{movie.releaseYear}</span>
          </div>
          <div className="mt-auto pt-8">
            <div
              className="mb-2 h-[2px] w-7"
              style={{ backgroundColor: theme.accent }}
              aria-hidden="true"
            />
            <p className="text-[10px] uppercase tracking-[0.12em] text-white/60 mb-1">
              {movie.languageLabel}
            </p>
            <p className="font-display text-[17px] leading-[1.15] font-semibold tracking-tight text-white line-clamp-3">
              {displayTitle}
            </p>
            <p className="mt-1.5 text-[11px] text-white/60 truncate">
              {movie.genre.slice(0, 2).join(' · ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
