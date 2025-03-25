'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';

interface JoystickControlsProps {
  position: 'left' | 'right';
}

export function JoystickControls({ position }: JoystickControlsProps) {
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const [isPressed, setIsPressed] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsPressed(true);
    updatePosition(e);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPressed) {
      updatePosition(e);
    }
  };

  const handleMouseUp = () => {
    setIsPressed(false);
    setJoystickPos({ x: 0, y: 0 });
  };

  const updatePosition = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setJoystickPos({
      x: Math.max(-1, Math.min(1, x)),
      y: Math.max(-1, Math.min(1, y)),
    });
  };

  return (
    <Card 
      className="w-48 h-48 bg-black/50 backdrop-blur-sm rounded-full relative cursor-pointer"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div 
        className="absolute w-16 h-16 bg-white/20 rounded-full border-2 border-white/50 transition-transform duration-50"
        style={{
          transform: `translate(${joystickPos.x * 64}px, ${joystickPos.y * 64}px)`,
          left: 'calc(50% - 32px)',
          top: 'calc(50% - 32px)',
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-white/50 pointer-events-none">
        {position === 'left' ? 'Movement' : 'Camera'}
      </div>
    </Card>
  );
}