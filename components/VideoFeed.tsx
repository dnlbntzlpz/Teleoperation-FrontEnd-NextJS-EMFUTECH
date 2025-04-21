'use client';

import { useEffect, useRef, useState } from 'react';
import { useRaspberryPi } from '@/context/RaspberryPiContext';
import { useConnection } from '@/context/ConnectionContext';
import { io, Socket } from 'socket.io-client';

export function VideoFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const { isConnecting, setIsConnecting, hasVideo, setHasVideo } = useConnection();

  const { piIP } = useRaspberryPi();

  useEffect(() => {
    let isCurrentConnection = true; // Add flag to track current connection

    // Connect to IMU Socket.IO
    const connectToIMU = () => {
      try {
        const socketUrl = `http://${process.env.NEXT_PUBLIC_API_IP}/imu`;

        console.log('Attempting to connect to Socket.IO:', socketUrl, piIP);
        const socket = io(socketUrl, {
          path: '/socket.io',
          query: { raspberry_ip: piIP },
          reconnection: true,
          reconnectionDelay: 3000,
          reconnectionAttempts: Infinity
        });
        
        socket.on('connect', () => {
          console.log('IMU Socket.IO connection established');
        });
        
        socket.on('imu_data', (data) => {
          try {
            console.log('IMU data received:', data);
          } catch (error) {
            console.error('Error handling IMU data:', error);
          }
        });
        
        socket.on('connect_error', (error) => {
          console.error('IMU Socket.IO connection error:', error);
        });
        
        socket.on('disconnect', (reason) => {
          console.log('IMU Socket.IO disconnected:', reason);
        });
        
        socketRef.current = socket;
      } catch (error) {
        console.error('Failed to create Socket.IO connection:', error);
      }
    };
    
    connectToIMU();
    
    const start = async () => {
      try {
        // Clean up any existing connection before starting a new one
        if (peerConnectionRef.current) {
          peerConnectionRef.current.close();
          peerConnectionRef.current = null;
        }
        
        setIsConnecting(true);
        
        // Create a new RTCPeerConnection
        const pc = new RTCPeerConnection();

        // Only proceed if this is still the current connection
        if (!isCurrentConnection) {
          pc.close();
          return;
        }

        peerConnectionRef.current = pc;

        pc.ontrack = (event) => {
          // Only update video if this is still the current connection
          if (isCurrentConnection && videoRef.current && videoRef.current.srcObject !== event.streams[0]) {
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
          body: JSON.stringify({...offer, raspberry_ip: piIP}),
          headers: {
            "Content-Type": "application/json"
          }
        });

        // Only proceed if this is still the current connection
        if (!isCurrentConnection) {
          pc.close();
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to establish WebRTC connection');
        }

        const answer = await response.json();
        
        // Only set remote description if this is still the current connection
        if (isCurrentConnection) {
          await pc.setRemoteDescription(answer);
        }

      } catch (error) {
        console.error('Error setting up WebRTC:', error);
        // Only update state if this is still the current connection
        if (isCurrentConnection) {
          setHasVideo(false);
        }
      } finally {
        // Only update state if this is still the current connection
        if (isCurrentConnection) {
          setIsConnecting(false);
        }
      }
    };

    start();

    // Alternative HTTP polling approach
    // const fetchIMUData = async () => {
    //   try {
    //     const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/imu/read`);
    //     if (response.ok) {
    //       const data = await response.json();
    //       console.log('IMU data (HTTP):', data);
    //     }
    //   } catch (error) {
    //     console.error('Error fetching IMU data:', error);
    //   }
    // };

    // Poll every second
    // const intervalId = setInterval(fetchIMUData, 1000);

    return () => {
      isCurrentConnection = false; // Mark this connection as obsolete
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
        setHasVideo(false);
      }
    };
  }, [setIsConnecting, setHasVideo, piIP]); // Add piIP to dependency array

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