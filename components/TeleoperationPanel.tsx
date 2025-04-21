'use client';

import { useState, useEffect } from 'react';
import { VideoFeed } from '@/components/VideoFeed';
import { StatusPanel } from '@/components/StatusPanel';
// import { CommandFeedback } from '@/components/CommandFeedback';
import { AlertCircle, Eye, EyeOff, Circle, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ConnectionProvider } from '@/context/ConnectionContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useRaspberryPi } from '@/context/RaspberryPiContext';

// Define an interface for the Pi object
interface PiConfig {
  id: string;
  name: string;
  ip: string;
}

// Use an array of Pi configurations
const PI_CONFIG: PiConfig[] = [
  {
    id: 'bulldozer',
    name: 'bulldozer',
    ip: '192.168.179.22',
  },
  {
    id: 'excavator',
    name: 'excavator',
    ip: '192.168.179.21',
  },
];

export default function TeleoperationPanel() {
  const [isUIVisible, setIsUIVisible] = useState(true);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const { toast } = useToast();
  const [selectedPi, setSelectedPi] = useState<string>(PI_CONFIG[0].id);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { setPiName, setPiIP } = useRaspberryPi();
  const [raspberryPiName, setRaspberryPiName] = useState<string | null>("bulldozer");
  const [raspberryPiIP, setRaspberryPiIP] = useState<string | null>("192.168.179.22");
  const [currentVelocity, setCurrentVelocity] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  // Function to send joystick values to the endpoint
  const sendJoystickValues = async (values: { 
    vehicle: string;
    direction: string; 
    arm_direction?: string; 
    left_pedal?: number; 
    right_pedal?: number; 
    arm_axis_1?: string; 
    arm_axis_2?: string; 
    arm_axis_3?: string; 
    rotation?: string;
  }) => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/controlls/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: { ...values, raspberry_ip: raspberryPiIP } }),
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
    let isPolling = true; // Add flag to control polling

    const pollGamepad = async () => {
      // Only continue if we're still meant to be polling
      if (!isPolling || !raspberryPiIP || !raspberryPiName) {
        return;
      }

      const gamepads = navigator.getGamepads();
      // Only get the relevant controllers based on the selected machine
      if (raspberryPiName === 'bulldozer') {
        const racing_wheel = gamepads.find((gamepad) => gamepad?.id ==='046d-c266-G923 Racing Wheel for PlayStation 4 and PC');
        const joystick_left = gamepads.find((gamepad) => gamepad?.id === '046d-c215-Extreme 3D pro');
        
        if (racing_wheel || joystick_left) {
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
          if (joystick_left) {
            const y = joystick_left.axes[1];
            arm_direction = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
          }

          // Calculate velocity
          const maxSpeed = 5;
          const leftWheelValue = Math.abs((pedals.left < 0) ? pedals.left : 0);
          const rightWheelValue = Math.abs((pedals.right < 0) ? pedals.right : 0);
          let calculatedVelocity = Math.round(((leftWheelValue + rightWheelValue) / 2 * maxSpeed) * 100) / 100;
          if (direction === 'backward') {
            calculatedVelocity *= -1;
          } else if (direction === 'stop') {
            calculatedVelocity = 0;
          }
          setCurrentVelocity(calculatedVelocity);

          // Only send if we still have the same IP we started with
          if (isPolling && raspberryPiIP) {
            await sendJoystickValues({
              vehicle: 'bulldozer',
              arm_direction, 
              direction, 
              left_pedal: pedals?.left, 
              right_pedal: pedals?.right
            });
          }
        }
      } else if (raspberryPiName === 'excavator') {
        const racing_wheel = gamepads.find((gamepad) => gamepad?.id ==='046d-c266-G923 Racing Wheel for PlayStation 4 and PC');
        const joystick_left = gamepads.find((gamepad) => gamepad?.id === '046d-c215-Extreme 3D pro');
        const joystick_right = gamepads.find((gamepad) => gamepad?.id === '11ff-0837-PXN-2113 Pro');

        if (racing_wheel || joystick_left || joystick_right) {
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

          let arm_axis_1 = "stop";
          let arm_axis_2 = "stop";
          let arm_axis_3 = "stop";
          let rotation = "stop";

          if (joystick_left) {
            const x = joystick_left.axes[0];
            const y = joystick_left.axes[1];
            arm_axis_2 = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
            rotation = (x < -0.3) ? 'left' : (x > 0.3 ? 'right' : 'stop');
          }

          if (joystick_right) {
            const x = joystick_right.axes[0];
            const y = joystick_right.axes[1];
            arm_axis_1 = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
            arm_axis_3 = (x < -0.3) ? 'up' : (x > 0.3 ? 'down' : 'stop');
          }

          // Calculate velocity
          const maxSpeed = 5;
          const leftWheelValue = Math.abs((pedals.left < 0) ? pedals.left : 0);
          const rightWheelValue = Math.abs((pedals.right < 0) ? pedals.right : 0);
          let calculatedVelocity = Math.round(((leftWheelValue + rightWheelValue) / 2 * maxSpeed) * 100) / 100;
          if (direction === 'backward') {
            calculatedVelocity *= -1;
          } else if (direction === 'stop') {
            calculatedVelocity = 0;
          }
          setCurrentVelocity(calculatedVelocity);

          // Only send if we still have the same IP we started with
          if (isPolling && raspberryPiIP) {
            await sendJoystickValues({
              vehicle: 'excavator',
              arm_axis_1,
              arm_axis_2,
              arm_axis_3,
              rotation,
              direction,
              left_pedal: pedals?.left,
              right_pedal: pedals?.right
            });
          }
        }
      }
      animationFrameId = requestAnimationFrame(pollGamepad);
    };

    if (gamepadConnected) {
      pollGamepad();
    }

    return () => {
      isPolling = false; // Stop polling when effect is cleaned up
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [gamepadConnected, raspberryPiName, raspberryPiIP]); // Add raspberryPiIP to dependencies

  const handleEmergencyStop = () => {
    toast({
      variant: "destructive",
      title: "Emergency Stop Activated",
      description: "All systems halted. Please reset to continue.",
    });
  };

  const handlePiSelection = (value: string) => {
    setSelectedPi(value);
    setIsModalOpen(true);
  };

  const handleConfirmSelection = async () => {
    try {
      const selectedPiConfig = PI_CONFIG.find(pi => pi.id === selectedPi);

      if (selectedPiConfig) {
        // Reset all control states to default
        setCurrentVelocity(0);
        // Cancel the current animation frame before changing the machine
        if (gamepadConnected) {
          setGamepadConnected(false);
          setTimeout(() => setGamepadConnected(true), 100);
        }
        setRaspberryPiIP(null);
        setRaspberryPiName(null);
        setRaspberryPiName(selectedPiConfig.name);
        setRaspberryPiIP(selectedPiConfig.ip);

        setPiIP(selectedPiConfig.ip);
        setPiName(selectedPiConfig.name);
        
        toast({
          title: "Success",
          description: `Successfully connected to ${selectedPiConfig.name}`,
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to change Raspberry Pi connection.",
      });
    } finally {
      setIsModalOpen(false);
    }
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setIsRecordModalOpen(false);
    toast({
      title: "Recording Started",
      description: "Now recording vehicle actions.",
    });
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    toast({
      title: "Recording Stopped",
      description: "Recording has been stopped.",
    });
  };

  return (
    <div className="relative h-screen bg-background text-foreground overflow-hidden">
      {/* Main Video Feed with HUD Overlay */}
      <div className="absolute inset-0">
        <VideoFeed key={raspberryPiIP}/>
      </div>

      <div className='grid absolute top-4 right-4 gap-y-4'>
        {/* Add Pi Selection before Emergency Stop */}
        <div className="grid w-96 gap-y-4 bg-black/50 backdrop-blur-sm p-4 rounded-lg">
          <Select value={selectedPi} onValueChange={handlePiSelection}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PI_CONFIG.map((pi) => (
                <SelectItem key={pi.id} value={pi.id}>
                  {pi.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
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

          <Button
            variant="outline"
            size="lg"
            onClick={() => isRecording ? handleStopRecording() : setIsRecordModalOpen(true)}
            className={isRecording ? "bg-red-500 hover:bg-red-600" : ""}
          >
            {isRecording ? (
              <>
                <Square className="mr-2 h-5 w-5" />
                Stop Recording
              </>
            ) : (
              <>
                <Circle className="mr-2 h-5 w-5 fill-current" />
                Start Recording
              </>
            )}
          </Button>
        </div>

        {/* Side Panel */}
        {isUIVisible && (
          <div className="grid gap-y-4">
            <StatusPanel velocity={Math.round(currentVelocity * 100) / 100} />
            {/* <CommandFeedback /> */}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Raspberry Pi Change</DialogTitle>
            <DialogDescription>
              Are you sure you want to connect to Raspberry Pi {selectedPi}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmSelection}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recording Modal */}
      <Dialog open={isRecordModalOpen} onOpenChange={setIsRecordModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Recording</DialogTitle>
            <DialogDescription>
              Are you sure you want to start recording the vehicle's actions?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRecordModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStartRecording}>
              Start Recording
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}