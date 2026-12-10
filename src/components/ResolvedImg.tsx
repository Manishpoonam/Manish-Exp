import React, { useEffect, useState } from 'react';
import { fetchMediaDataUrlFromFirestore, useResolvedMediaUrl } from '../lib/mediaStore';
import { isFirestoreMediaRef } from '../lib/mediaUtils';

interface ResolvedImgProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | undefined | null;
}

export function ResolvedImg({ src, alt = '', className = '', onError, ...rest }: ResolvedImgProps) {
  const resolvedSrc = useResolvedMediaUrl(src);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const [fallbackAttempted, setFallbackAttempted] = useState(false);

  useEffect(() => {
    setFallbackSrc(null);
    setFallbackAttempted(false);
  }, [src]);

  const activeSrc = fallbackSrc || resolvedSrc;

  if (!activeSrc) {
    return (
      <div
        aria-hidden="true"
        className={`animate-pulse bg-[var(--surface-subtle)] ${className}`}
      />
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      className={className}
      onError={(e) => {
        if (!fallbackAttempted && src && isFirestoreMediaRef(src)) {
          setFallbackAttempted(true);
          void fetchMediaDataUrlFromFirestore(src).then((dataUrl) => {
            if (dataUrl) setFallbackSrc(dataUrl);
          });
          return;
        }
        onError?.(e);
      }}
      {...rest}
    />
  );
}
