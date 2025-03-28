'use client';

import { useEffect, useRef } from 'react';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      // Use the Flask server's video endpoint
      videoRef.current.src = 'http://192.168.0.143:8080/video';
    }
  }, []);

  return (
    <div className="relative w-full h-full">
      <img
        src="http://192.168.0.143:8080"
        className="w-full h-full object-cover"
        alt='Live Video'
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
    </div>
  );
}