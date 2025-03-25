'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { CheckCircle, Wifi, WifiOff } from 'lucide-react';

export function StatusPanel() {
  return (
    <Card className="w-96 bg-black/50 backdrop-blur-sm text-white p-4">
      <h3 className="text-lg font-semibold mb-4">System Status</h3>
      
      <div className="space-y-4">
        {/* Main Power */}
        <div className="flex items-center justify-between">
          <span>Main Power</span>
          <Badge variant="default" className="bg-green-500">
            <CheckCircle className="w-4 h-4 mr-1" />
            Online
          </Badge>
        </div>
        {/* Network Latency */}
        <div className="flex items-center justify-between">
          <span>Network Latency</span>
          <Badge variant="default" className="bg-green-500">45ms</Badge>
        </div>
        {/* Autonomous Mode Toggle */}
        <div className="flex items-center justify-between">
          <span>Autonomous Mode</span>
          <Switch />
        </div>

        {/* Connection Status Connected/Disconnected */}
        <div className="flex items-center justify-between">
          <span>Connection Status</span>
          <Badge variant="default" className="bg-green-500">
            <Wifi className="w-4 h-4 mr-1" />
            Connected
          </Badge>
        </div>

        {/* Velocity */}
        <div className='flex items-center justify-between'>
          <span>Velocity</span>
          <Badge variant="default" className="bg-green-500">2.5 m/s</Badge>
        </div>
      </div>
    </Card>
  );
}