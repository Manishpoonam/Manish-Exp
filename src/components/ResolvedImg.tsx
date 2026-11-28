import React from 'react';
import { useResolvedMediaUrl } from '../lib/mediaStore';

interface ResolvedImgProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | undefined | null;
}

export function ResolvedImg({ src, alt = '', className = '', ...rest }: ResolvedImgProps) {
  const resolvedSrc = useResolvedMediaUrl(src);

  if (!resolvedSrc) {
    return (
      <div
        aria-hidden="true"
        className={`animate-pulse bg-[var(--surface-subtle)] ${className}`}
      />
    );
  }

  return <img src={resolvedSrc} alt={alt} className={className} {...rest} />;
}
