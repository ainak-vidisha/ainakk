import { Glasses } from 'lucide-react';
import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export function EditorialImage({ src, alt, title, className = '' }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high p-6 text-center ${className}`}
      >
        <Glasses className="w-8 h-8 text-primary/70 stroke-[1.5]" aria-hidden="true" />
        <span className="font-headline text-headline-sm text-on-surface-variant text-balance">
          {title || 'AINAK Atelier Plate'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
