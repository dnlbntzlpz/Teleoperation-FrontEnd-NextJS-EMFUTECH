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
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const { toast } = useToast();

  // Function to send joystick values to the endpoint
  const sendJoystickValues = async (values: { arm_direction: string; direction: string; left_pedal?: number; right_pedal?: number }) => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/controlls/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
      
      if (!response.ok) {
        throw new Error('Failed to send joystick values');
      }
    } catch (error) {
      console.error('Error sending joystick values:', error);
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Failed to send joystick values to the server.",
      });
    }
  };

  // Gamepad connection handler
  useEffect(() => {
    const handleGamepadConnected = (e: GamepadEvent) => {
      setGamepadConnected(true);
      toast({
        title: "Gamepad Connected",
        description: "Joystick controls are now active.",
      });
    };

    const handleGamepadDisconnected = (e: GamepadEvent) => {
      setGamepadConnected(false);
      toast({
        variant: "destructive",
        title: "Gamepad Disconnected",
        description: "Joystick controls are inactive.",
      });
    };

    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);

    return () => {
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
    };
  }, [toast]);

  // Gamepad polling
  useEffect(() => {
    let animationFrameId: number;

    const  pollGamepad = async () => {
      const gamepads = navigator.getGamepads();
      //const gamepad = gamepads[0]; // Use the first connected gamepad
      const joystick = gamepads.find((gamepad) => gamepad?.id === '046d-c215-Extreme 3D pro');
      const racing_wheel = gamepads.find((gamepad) => gamepad?.id ==='046d-c266-G923 Racing Wheel for PlayStation 4 and PC');
      
      if (joystick || racing_wheel) {
        // Get the left stick values (axes 0 and 1)
        //const x = gamepad.axes[0];
        let direction = 'stop';
        let pedals = {
          left: 0,
          right: 0
        };
        if (racing_wheel) {
          pedals.left = racing_wheel?.axes[1];
          pedals.right = racing_wheel?.axes[2];
          direction = racing_wheel?.buttons[14]?.pressed ? 'forward' : (racing_wheel?.buttons[15]?.pressed ? 'backward' : 'stop');
        }
        let arm_direction = 'stop';
        if (joystick) {
          const y = joystick.axes[1];
          arm_direction = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
        }
        //const wheel_direction_value = (x < -0.3) ? 'forward' : (x > 0.3 ? 'backward' : 'stop');
        //const arm_direction_value = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
        await sendJoystickValues({arm_direction: arm_direction, direction: direction, left_pedal: pedals?.left, right_pedal: pedals?.right});
      }
      animationFrameId = requestAnimationFrame(pollGamepad);
    };

    if (gamepadConnected) {
      pollGamepad();
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [gamepadConnected]);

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