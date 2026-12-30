import React, { useState } from 'react';
import { Mountain } from 'lucide-react';
import { resolveMediaFallback, resolveMediaSrc } from '../data/socotraMedia';

interface SafeImageProps {
  photoKey: string;
  customUrl?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  photoKey,
  customUrl,
  alt,
  className = '',
  imgClassName = '',
}) => {
  const [failed, setFailed] = useState(false);
  const src = resolveMediaSrc(photoKey, customUrl);
  const fallbackBg = resolveMediaFallback(photoKey);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center text-white/80 ${className}`}
        style={{ background: fallbackBg }}
        role="img"
        aria-label={alt}
      >
        <Mountain className="w-8 h-8 opacity-75" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: fallbackBg }}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
        loading="lazy"
      />
    </div>
  );
};
