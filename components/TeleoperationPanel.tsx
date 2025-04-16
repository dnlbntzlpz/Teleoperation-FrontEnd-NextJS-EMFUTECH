'use client';

import { useState, useEffect } from 'react';
import { VideoFeed } from '@/components/VideoFeed';
import { StatusPanel } from '@/components/StatusPanel';
// import { CommandFeedback } from '@/components/CommandFeedback';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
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
    name: 'Bulldozer',
    ip: '192.168.179.22',
  },
  {
    id: 'excavator',
    name: 'Excavator',
    ip: '192.168.179.21',
  },
];

export default function TeleoperationPanel() {
  const [isUIVisible, setIsUIVisible] = useState(true);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const { toast } = useToast();
  const [selectedPi, setSelectedPi] = useState<string>(PI_CONFIG[0].id);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { piName, piIP, setPiName, setPiIP } = useRaspberryPi();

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
      console.log("Entré");
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/controlls/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: { ...values, raspberry_ip: piIP } }),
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
    let lastSentValues: any = null; // Add this to track last sent values

    const pollGamepad = async () => {
      const gamepads = navigator.getGamepads();
      const joystick_left = gamepads.find((gamepad) => gamepad?.id === '046d-c215-Extreme 3D pro');
      const joystick_right = gamepads.find((gamepad) => gamepad?.id === '11ff-0837-PXN-2113 Pro');
      const racing_wheel = gamepads.find((gamepad) => gamepad?.id ==='046d-c266-G923 Racing Wheel for PlayStation 4 and PC');

      if (joystick_left || joystick_right || racing_wheel) {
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
          arm_axis_3 = (x < -0.3) ? 'left' : (x > 0.3 ? 'right' : 'stop');
        }

        // Create the values object based on the machine type
        let values;
        if (piName === 'Bulldozer') {
          let arm_direction = 'stop';
          if (joystick_left) {
            const y = joystick_left.axes[1];
            arm_direction = (y < -0.3) ? 'up' : (y > 0.3 ? 'down' : 'stop');
          }
          values = {
            vehicle: 'bulldozer',
            arm_direction, 
            direction, 
            left_pedal: pedals?.left, 
            right_pedal: pedals?.right
          };
        }
        else if (piName === 'Excavator') {
          values = {
            vehicle: 'excavator',
            arm_axis_1,
            arm_axis_2,
            arm_axis_3,
            rotation,
            direction,
            left_pedal: pedals?.left,
            right_pedal: pedals?.right
          };
        }

        // Only send if values have changed
        if (values && JSON.stringify(values) !== JSON.stringify(lastSentValues)) {
          await sendJoystickValues(values);
          lastSentValues = values;
        }
      }
      animationFrameId = requestAnimationFrame(pollGamepad);
    };

    if (gamepadConnected) {
      lastSentValues = null; // Reset last sent values when gamepad connects
      pollGamepad();
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      lastSentValues = null; // Clean up when unmounting
    };
  }, [gamepadConnected, piName, piIP, toast]);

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
      console.log(selectedPi);
      const selectedPiConfig = PI_CONFIG.find(pi => pi.id === selectedPi);
      console.log(selectedPiConfig);
      if (selectedPiConfig) {
        setPiName(selectedPiConfig.name);
        setPiIP(selectedPiConfig.ip);
        console.log("Cambiando");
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

  return (
    <div className="relative h-screen bg-background text-foreground overflow-hidden">
      {/* Main Video Feed with HUD Overlay */}
      <div className="absolute inset-0">
        <VideoFeed key={piIP}/>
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
        </div>

        {/* Side Panel */}
        {isUIVisible && (
          <div className="grid gap-y-4">
            <StatusPanel />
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
    </div>
  );
}