'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { useConnection } from '@/context/ConnectionContext';
import { useRaspberryPi } from '@/context/RaspberryPiContext';

interface LatencyResponse {
  successful: boolean;
  latency?: number;
  unit?: string;
  message?: string;
}

interface StatusPanelProps {
  velocity: number;
}

export function StatusPanel({ velocity }: StatusPanelProps) {
  const { hasVideo, isConnecting } = useConnection();
  const { piIP } = useRaspberryPi();
  const [latency, setLatency] = useState<number | null>(null);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const measureLatency = async () => {
      try {
        const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/ping/latency`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raspberry_ip: piIP }),
        });

        const data: LatencyResponse = await response.json();
        console.log(data);

        if (data.successful && data.latency !== undefined) {
          setLatency(data.latency);
        } else {
          console.error('Latency measurement failed:', data.message);
          setLatency(null);
        }
      } catch (error) {
        console.error('Error measuring latency:', error);
        setLatency(null);
      }
    };

    // Measure latency every 5 seconds if video feed is connected
    if (hasVideo) {
      measureLatency();
      intervalId = setInterval(measureLatency, 1000);
    } else {
      setLatency(null);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [hasVideo, piIP]);

  const getLatencyColor = (latency: number): string => {
    if (latency < 100) return 'bg-green-500';
    if (latency < 300) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="w-96 bg-black/50 backdrop-blur-sm text-white p-4">
      <h3 className="text-lg font-semibold mb-4">System Status</h3>
      
      <div className="space-y-4">
        {/* Connection Status Connected/Disconnected */}
        <div className="flex items-center justify-between">
          <span>Connection Status</span>
          {(isConnecting && !!latency) ? (
            <Badge variant="default" className="bg-yellow-500">
              <Wifi className="w-4 h-4 mr-1 animate-pulse" />
              Connecting
            </Badge>
          ) : hasVideo ? (
            <Badge variant="default" className="bg-green-500">
              <Wifi className="w-4 h-4 mr-1" />
              Connected
            </Badge>
          ) : (
            <Badge variant="default" className="bg-red-500">
              <WifiOff className="w-4 h-4 mr-1" />
              Disconnected
            </Badge>
          )}
        </div>
        
        {/* Network Latency */}
        <div className="flex items-center justify-between">
          <span>Network Latency</span>
          {latency !== null ? (
            <Badge 
              variant="default" 
              className={getLatencyColor(latency)}
            >
              {latency}ms
            </Badge>
          ) : (
            <Badge variant="default" className="bg-red-500">
              N/A
            </Badge>
          )}
        </div>
        
        {/* Autonomous Mode Toggle */}
        {/* <div className="flex items-center justify-between">
          <span>Autonomous Mode</span>
          <Switch />
        </div> */}

        {/* Velocity */}
        <div className='flex items-center justify-between'>
          <span>Velocity</span>
          <Badge variant="default" className="bg-green-500">{velocity} m/s</Badge>
        </div>
      </div>
    </Card>
  );
}