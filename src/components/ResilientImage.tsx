import React, { useState } from 'react';
import { Home } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle = 'Reclaim Housing Disrepair',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className="w-full h-full bg-gradient-to-br from-[#2E2B8C]/10 via-slate-100 to-[#679917]/15 flex flex-col items-center justify-center p-6 text-center"
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-xl bg-[#2E2B8C]/10 text-[#2E2B8C] flex items-center justify-center mb-2">
          <Home className="w-5 h-5" />
        </div>
        <span className="text-xs font-semibold text-[#2E2B8C]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
