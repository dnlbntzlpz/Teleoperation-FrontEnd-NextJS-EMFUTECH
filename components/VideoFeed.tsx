'use client';

import { useEffect, useRef } from 'react';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const ApiUrl = process.env.API_URL;

  useEffect(() => {
    if (videoRef.current && ApiUrl) {
      videoRef.current.src = `${ApiUrl}/video`;
    }
  }, [ApiUrl]);

  return (
    <div className="relative w-full h-full">
      <img
        src={ApiUrl}
        className="w-full h-full object-cover"
        alt='Live Video'
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
    </div>
  );
}