'use client';

import { useEffect, useRef, useState } from 'react';
import { useConnection } from '@/context/ConnectionContext';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const { isConnecting, setIsConnecting, hasVideo, setHasVideo } = useConnection();

  useEffect(() => {
    // Connect to IMU WebSocket
    const connectToIMU = () => {
      try {
        // Determine the correct WebSocket protocol based on the page's protocol
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${process.env.NEXT_PUBLIC_API_IP}/mqtt/imu`;

        console.log('Attempting to connect to WebSocket:', wsUrl);
        const ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          console.log('IMU WebSocket connection established');
        };
        
        ws.onmessage = (event) => {
          const imuData = JSON.parse(event.data);
          console.log('IMU data received:', imuData);
        };
        
        ws.onerror = (error) => {
          console.error('IMU WebSocket error:', error);
        };
        
        ws.onclose = (event) => {
          console.log('IMU WebSocket connection closed', event.code, event.reason);
          
          // Attempt to reconnect after a delay if connection was closed unexpectedly
          if (event.code !== 1000) {
            console.log('Attempting to reconnect in 3 seconds...');
            setTimeout(connectToIMU, 3000);
          }
        };
        
        websocketRef.current = ws;
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
      }
    };
    
    connectToIMU();
    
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

        // Send the offer to the WebRTC server
        const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/webrtc/offer`, {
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

    // Alternative HTTP polling approach
    const fetchIMUData = async () => {
      try {
        const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/mqtt/imu`);
        if (response.ok) {
          const data = await response.json();
          console.log('IMU data (HTTP):', data);
        }
      } catch (error) {
        console.error('Error fetching IMU data:', error);
      }
    };

    // Poll every second
    const intervalId = setInterval(fetchIMUData, 1000);

    // Cleanup function
    return () => {
      clearInterval(intervalId);
      // Close WebSocket connection when component unmounts
      if (websocketRef.current) {
        websocketRef.current.close();
      }
      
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