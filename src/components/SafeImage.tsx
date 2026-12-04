import React, { useEffect, useRef, useState } from 'react';
import { Leaf } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  onLoad,
  onError,
  ...rest
}: SafeImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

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
      ref={imgRef}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setFailed(true);
        onError?.(e);
      }}
      className={`transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        loaded ? 'opacity-100' : 'opacity-0'
      } ${className}`}
      {...rest}
    />
  );
}
