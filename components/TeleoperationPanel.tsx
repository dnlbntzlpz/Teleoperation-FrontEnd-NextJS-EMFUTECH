'use client';

import { useState, useEffect } from 'react';
import { VideoFeed } from '@/components/VideoFeed';
import { StatusPanel } from '@/components/StatusPanel';
import { CommandFeedback } from '@/components/CommandFeedback';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ConnectionProvider } from '@/context/ConnectionContext';

export default function TeleoperationPanel() {
  const [isUIVisible, setIsUIVisible] = useState(true);
  const { toast } = useToast();

  const handleEmergencyStop = () => {
    toast({
      variant: "destructive",
      title: "Emergency Stop Activated",
      description: "All systems halted. Please reset to continue.",
    });
  };

  return (
    <ConnectionProvider>
      <div className="relative h-screen bg-background text-foreground overflow-hidden">
        {/* Main Video Feed with HUD Overlay */}
        <div className="absolute inset-0">
          <VideoFeed />
        </div>

        <div className='grid absolute top-4 right-4 gap-y-4'>
          {/* Emergency Stop and UI Toggle */}
          <div className="grid w-96 gap-y-4 bg-black/50 backdrop-blur-sm p-4 rounded-lg">
{/*           <Button 
              variant="destructive" 
              size="lg"
              className="animate-pulse"
              onClick={handleEmergencyStop}
            >
              <AlertCircle className="mr-2 h-5 w-5" />
              Emergency Stop
            </Button> */}
            <Button
              variant="outline"
              size="lg"
              onClick={() => setIsUIVisible(!isUIVisible)}
            >
              {isUIVisible ? (
                <>
                  <EyeOff className="mr-2 h-5 w-5" />
                  Hide UI
                </>
              ) : (
                <>
                  <Eye className="mr-2 h-5 w-5" />
                  Show UI
                </>
              )}
            </Button>
          </div>

          {/* Side Panel */}
          {isUIVisible && (
            <div className="grid gap-y-4">
              <StatusPanel />
              {/* <CommandFeedback /> */}
            </div>
          )}
        </div>
      </div>
    </ConnectionProvider>
  );
}