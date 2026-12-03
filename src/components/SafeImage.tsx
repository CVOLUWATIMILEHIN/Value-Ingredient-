import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  ...rest
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#f1f6f2] to-[#e2ebe2] text-[#181e19] p-6 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackLabel || 'Value Ingredients LTD visual'}
      >
        <Leaf className="w-8 h-8 text-[#1ecd56] mb-2" aria-hidden="true" />
        <span className="font-display text-xs font-medium text-[#5f695f]">
          {fallbackLabel || alt || 'Value Ingredients LTD'}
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
      className={className}
      {...rest}
    />
  );
}
