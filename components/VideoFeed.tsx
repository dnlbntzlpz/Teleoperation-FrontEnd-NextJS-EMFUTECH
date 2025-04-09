'use client';

import { useEffect, useRef } from 'react';
import { useConnection } from '@/context/ConnectionContext';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const { isConnecting, setIsConnecting, hasVideo, setHasVideo } = useConnection();

  useEffect(() => {
    const start = async () => {
      try {
        setIsConnecting(true);
        
        // Create a new RTCPeerConnection
        const pc = new RTCPeerConnection();

        // Store the peer connection in the ref
        peerConnectionRef.current = pc;

        // Display incoming stream
        pc.ontrack = (event) => {
          if (videoRef.current && videoRef.current.srcObject !== event.streams[0]) {
            videoRef.current.srcObject = event.streams[0];
            setHasVideo(true);
          }
        };

        // Request to receive only video
        pc.addTransceiver("video", { direction: "recvonly" });

        // Create and set local description
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        console.log('Local description:', pc.localDescription);

        // Send the offer to the WebRTC server
        const response = await fetch(`http://localhost:8080/webrtc/offer`, {
          method: "POST",
          body: JSON.stringify(pc.localDescription),
          headers: {
            "Content-Type": "application/json"
          }
        });

        if (!response.ok) {
          throw new Error('Failed to establish WebRTC connection');
        }

        const answer = await response.json();
        console.log('Remote answer:', answer);
        
        // Set the remote description
        await pc.setRemoteDescription(answer);

      } catch (error) {
        console.error('Error setting up WebRTC:', error);
        setHasVideo(false);
      } finally {
        setIsConnecting(false);
      }
    };

    start();

    // Cleanup function
    return () => {
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        setHasVideo(false);
      }
    };
  }, [setIsConnecting, setHasVideo]);

  return (
    <div className="relative w-full h-full">
      {isConnecting ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-white">Connecting to video stream...</div>
        </div>
      ) : !hasVideo ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-white">No video available</div>
        </div>
      ) : null}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
        style={{ border: '2px solid #333' }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
    </div>
  );
}