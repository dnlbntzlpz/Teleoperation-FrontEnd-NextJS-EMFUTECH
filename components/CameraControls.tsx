'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Maximize2, Minimize2 } from 'lucide-react';

export function CameraControls() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeCamera, setActiveCamera] = useState(1);

  const cameras = [
    { id: 1, name: 'Main View', thumbnail: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=400&q=80' },
    { id: 2, name: 'Side View', thumbnail: 'https://images.unsplash.com/photo-1581093458791-9d42eede2a08?auto=format&fit=crop&w=400&q=80' },
    { id: 3, name: 'Rear View', thumbnail: 'https://images.unsplash.com/photo-1581093458791-9d42eede2a08?auto=format&fit=crop&w=400&q=80' },
  ];

  return (
    <Card className={`bg-black/50 backdrop-blur-sm text-white transition-all duration-300 ${isExpanded ? 'w-80' : 'w-16'}`}>
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <Minimize2 className="h-5 w-5" />
            ) : (
              <Maximize2 className="h-5 w-5" />
            )}
          </Button>
          {isExpanded && <h3 className="text-lg font-semibold">Cameras</h3>}
        </div>

        {isExpanded && (
          <div className="space-y-4">
            {cameras.map((camera) => (
              <div
                key={camera.id}
                className={`relative rounded-lg overflow-hidden cursor-pointer transition-all duration-200 ${
                  activeCamera === camera.id ? 'ring-2 ring-white' : 'opacity-70'
                }`}
                onClick={() => setActiveCamera(camera.id)}
              >
                <img
                  src={camera.thumbnail}
                  alt={camera.name}
                  className="w-full h-24 object-cover"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-2 flex items-center justify-between">
                  <span className="text-sm">{camera.name}</span>
                  {activeCamera === camera.id ? (
                    <Camera className="h-4 w-4 text-green-400" />
                  ) : (
                    <CameraOff className="h-4 w-4" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}