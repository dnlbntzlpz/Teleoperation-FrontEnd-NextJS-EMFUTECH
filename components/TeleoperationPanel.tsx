'use client';

import { useState, useEffect, useRef } from 'react';
import { VideoFeed } from '@/components/VideoFeed';
import { StatusPanel } from '@/components/StatusPanel';
import { AutonomyControls } from './AutonomyControls';
import { Eye, EyeOff, Circle, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRaspberryPi } from '@/context/RaspberryPiContext';
import { io, Socket } from 'socket.io-client';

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
    ip: '192.168.179.24',
  },
];

interface Command {
  arm_axis_1: string;
  arm_axis_2: string;
  arm_axis_3: string;
  rotation: string;
  direction: string;
  left_pedal: number;
  right_pedal: number;
}

interface Action {
  id: string;
  name: string;
}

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
  const [commandData, setCommandData] = useState<Command>({
    arm_axis_1: 'stop',
    arm_axis_2: 'stop',
    arm_axis_3: 'stop',
    rotation: 'stop',
    direction: 'stop',
    left_pedal: 0,
    right_pedal: 0
  });
  const commandDataRef = useRef<Command>(commandData);
  const [availableActions, setAvailableActions] = useState<Action[]>([]);
  const [selectedAction, setSelectedAction] = useState<string>("");
  const [actionName, setActionName] = useState<string>("");
  const [currentActionId, setCurrentActionId] = useState<string>("");
  const socketRef = useRef<Socket | null>(null);
  const isStationaryRef = useRef(true);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  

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

  const registerAction = async (actionName: string): Promise<string | null> => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/database/movement/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action_name: actionName
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to register action');
      }
      
      const data = await response.json();
      console.log("Action registered with ID:", data.id);
      toast({
        title: "Action Registered",
        description: `Action "${actionName}" has been registered with ID: ${data.id}`,
      });
      return data.id;
    } catch (error) {
      console.error('Error registering action:', error);
      toast({
        variant: "destructive",
        title: "Registration Error",
        description: "Failed to register action with the server.",
      });
      return null;
    }
  };

  const sendRecordingData = async (data: {
    action_id?: string;
    imu_data: {
      x: number;
      y: number;
      z: number;
    };
    control_data: {
      arm_axis_1: string;
      arm_axis_2: string;
      arm_axis_3: string;
      rotation: string;
      direction: string;
      left_pedal: number;
      right_pedal: number;
    };
  }) => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/database/store_info`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action_id: data.action_id,
          imu_data: data.imu_data,
          control_data: data.control_data,
        }),
      });
      console.log("Data sent");
    } catch (error) {
      console.error('Error sending recording data:', error);
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Failed to send recording data to the server.",
      });
    }
  }

  // Fetch available actions
  const fetchAvailableActions = async () => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/database/movement/list`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch available actions');
      }
      
      const data = await response.json();
      console.log(data);
      setAvailableActions(data.data || []);
    } catch (error) {
      console.error('Error fetching available actions:', error);
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Failed to fetch available actions from the server.",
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
          if (isPolling && raspberryPiIP && !isExecutingAction) {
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
            rotation = (x < -0.9) ? 'left' : (x > 0.9 ? 'right' : 'stop');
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

          // Calculate if the vehicle is stationary
          const isStationaryValue = 
            arm_axis_1 === 'stop' &&
            arm_axis_2 === 'stop' &&
            arm_axis_3 === 'stop' &&
            rotation === 'stop' &&
            (direction === 'stop' || (pedals?.left === 1 || pedals?.left === 0)) &&
            (direction === 'stop' || (pedals?.right === 1 || pedals?.right === 0));
          
          isStationaryRef.current = isStationaryValue;

          const command_data = {
            arm_axis_1,
            arm_axis_2,
            arm_axis_3,
            rotation,
            direction,
            left_pedal: pedals?.left,
            right_pedal: pedals?.right
          };

          setCommandData(command_data);
          // Only send if we still have the same IP we started with
          if (isPolling && raspberryPiIP) {
            await sendJoystickValues({...command_data, vehicle: 'excavator'});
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

  // Add new useEffect for IMU connection
  useEffect(() => {
    const connectToIMU = () => {
      try {
        const socketUrl = `http://${process.env.NEXT_PUBLIC_API_IP}/imu`;
        
        console.log('Attempting to connect to Socket.IO:', socketUrl, raspberryPiIP);
        const socket = io(socketUrl, {
          path: '/socket.io',
          query: { raspberry_ip: raspberryPiIP },
          reconnection: true,
          reconnectionDelay: 3000,
          reconnectionAttempts: Infinity
        });
        
        socket.on('connect', () => {
          console.log('IMU Socket.IO connection established');
        });
        
        socket.on('imu_data', async (data) => {
          try {
            // console.log("IMU data received:", data);
            // Always use the latest command data
            if (isRecording) {
              await sendRecordingData({
                action_id: currentActionId,
                imu_data: data,
                control_data: { ...commandDataRef.current }
              });
            }
          } catch (error) {
            console.error('Error handling IMU data:', error);
          }
        });
        
        socket.on('connect_error', (error) => {
          console.error('IMU Socket.IO connection error:', error);
          toast({
            variant: "destructive",
            title: "IMU Connection Error",
            description: "Failed to connect to IMU data stream.",
          });
        });
        
        socket.on('disconnect', (reason) => {
          console.log('IMU Socket.IO disconnected:', reason);
        });
        
        socketRef.current = socket;
      } catch (error) {
        console.error('Failed to create Socket.IO connection:', error);
      }
    };

    if (raspberryPiIP) {
      connectToIMU();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [raspberryPiIP, isRecording, currentActionId, raspberryPiName]);

  // Fetch available actions when component mounts or when raspberryPiIP changes
  useEffect(() => {
    if (raspberryPiIP && raspberryPiName === 'excavator') {
      fetchAvailableActions();
    }
  }, [raspberryPiIP, raspberryPiName]);

  // Keep commandDataRef in sync with commandData
  useEffect(() => {
    commandDataRef.current = commandData;
  }, [commandData]);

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

  const findActionByName = async (actionName: string): Promise<string | null> => {
    try {
      const response = await fetch(`http://${process.env.NEXT_PUBLIC_API_IP}/database/movement/find?action_name=${actionName}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to search for action');
      }
      
      const data = await response.json();

      if (data.successful) {
        console.log("Found existing action with ID:", data.data.id);
        toast({
          title: "Action Found",
          description: `Found existing action "${actionName}" with ID: ${data.id}`,
        });
        return data.data.id;
      }
      
      return null; // No existing action found
    } catch (error) {
      console.error('Error searching for action:', error);
      toast({
        variant: "destructive",
        title: "Search Error",
        description: "Failed to search for existing action on the server.",
      });
      return null;
    }
  };

  const handleStartRecording = async () => {
    if (!actionName.trim()) {
      toast({
        variant: "destructive",
        title: "Action Name Required",
        description: "Please enter a name for the action before recording.",
      });
      return;
    }
    
    // If we're using an existing action from the dropdown
    if (selectedAction) {
      setCurrentActionId(selectedAction);
      setIsRecording(true);
      setIsRecordModalOpen(false);
      console.log(`Now recording existing action "${selectedAction}"`);
      toast({
        title: "Recording Started",
        description: `Now recording action with ID: ${selectedAction}`,
      });
      return;
    }
    
    // Check if action with this name already exists
    const existingActionId = await findActionByName(actionName);
    
    if (existingActionId) {
      // Action already exists, use that ID
      setCurrentActionId(existingActionId);
      setIsRecording(true);
      setIsRecordModalOpen(false);
      console.log(`Now recording existing action "${actionName}" with ID: ${existingActionId}`);
      toast({
        title: "Recording Started",
        description: `Now recording existing action "${actionName}"`,
      });
      return;
    }
    
    // Register new action since it doesn't exist
    const newActionId = await registerAction(actionName);
    
    if (newActionId) {
      setCurrentActionId(newActionId);
      setIsRecording(true);
      setIsRecordModalOpen(false);
      console.log(`Now recording new action "${actionName}" with ID: ${newActionId}`);
      toast({
        title: "Recording Started",
        description: `Now recording new action "${actionName}"`,
      });
    }
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    console.log("Recording stopped.");
    toast({
      title: "Recording Stopped",
      description: `Recording has been stopped.`,
    });
    setActionName(""); // Reset action name after recording
    setSelectedAction(""); // Reset selected action
    setCurrentActionId(""); // Reset current action ID
    fetchAvailableActions(); // Refresh the action list after recording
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

          {raspberryPiName === 'excavator' && (
            <Button
              variant="outline"
              size="lg"
              onClick={async () => {
                if (isRecording) {
                  handleStopRecording();
                } else {
                  try {
                    // Show loading toast
                    toast({
                      title: "Loading Actions",
                      description: "Fetching available actions...",
                    });
                    
                    // Fetch actions and wait for it to complete
                    await fetchAvailableActions();
                    
                    // Only open modal after fetch is complete
                    setIsRecordModalOpen(true);
                  } catch (error) {
                    console.error("Error fetching actions:", error);
                    toast({
                      variant: "destructive",
                      title: "Error",
                      description: "Failed to load available actions.",
                    });
                  }
                }
              }}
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
          )}
        </div>

        {/* Side Panel */}
        {isUIVisible && (
          <div className="grid gap-y-4">
            <StatusPanel velocity={Math.round(currentVelocity * 100) / 100} />
            {raspberryPiName === "excavator" && (
              <AutonomyControls
                isExecutingAction={isExecutingAction}
                setIsExecutingAction={setIsExecutingAction}
              />
            )}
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
            <DialogDescription className="pt-3">
              Create a new action or select an existing one to record.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Label htmlFor="action-name">Action Name</Label>
                <span className="text-xs text-muted-foreground">(Create new action)</span>
              </div>
              <Input 
                id="action-name" 
                placeholder="Enter action name" 
                value={actionName}
                onChange={(e) => {
                  setActionName(e.target.value);
                  // Clear selected action when typing a new name
                  if (e.target.value && selectedAction) {
                    setSelectedAction("");
                  }
                }}
                disabled={!!selectedAction}
              />
            </div>
            
            {availableActions.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="action-select">Available Actions</Label>
                  <span className="text-xs text-muted-foreground">(Select existing action)</span>
                </div>
                <Select
                  value={selectedAction}
                  onValueChange={(value) => {
                    setSelectedAction(value);
                    // Prefill the action name when selecting an existing action
                    if (value) {
                      const action = availableActions.find(a => a.id === value);
                      if (action) {
                        setActionName(action.name);
                      }
                    } else {
                      // Clear action name if selection is cleared
                      setActionName("");
                    }
                  }}
                  disabled={!!actionName && !selectedAction}
                >
                  <SelectTrigger id="action-select">
                    <SelectValue placeholder="Select Existing Action" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableActions.map((action) => (
                      <SelectItem key={action.id} value={action.id}>
                        {action.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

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