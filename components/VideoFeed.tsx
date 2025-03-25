'use client';

import { useEffect, useRef } from 'react';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Simulate video feed with a placeholder
    // In production, replace with actual WebRTC/RTSP implementation
    if (videoRef.current) {
      videoRef.current.src = 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=2560&q=80';
    }
  }, []);

  return (
    <div className="relative w-full h-full">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        autoPlay
        muted
        loop
        playsInline
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
    </div>
  );
}