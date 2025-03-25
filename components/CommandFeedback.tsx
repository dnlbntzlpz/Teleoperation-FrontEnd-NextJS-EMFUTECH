'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Check, AlertTriangle } from 'lucide-react';

export function CommandFeedback() {
  const [commands, setCommands] = useState<Array<{
    id: number;
    message: string;
    type: 'success' | 'warning';
    timestamp: Date;
  }>>([]);

  useEffect(() => {
    // Simulate incoming commands
    const interval = setInterval(() => {
      const newCommand = {
        id: Date.now(),
        message: Math.random() > 0.5 ? 'Arm position adjusted' : 'Speed regulated',
        type: Math.random() > 0.2 ? 'success' : 'warning',
        timestamp: new Date(),
      };

      setCommands(prev => [...prev.slice(-4), newCommand]);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="bg-black/50 backdrop-blur-sm text-white p-4 w-96">
      <h3 className="text-lg font-semibold mb-4">Command Feedback</h3>
      <div className="space-y-2">
        {commands.map((command) => (
          <div
            key={command.id}
            className={`flex items-center gap-2 p-2 rounded-md ${
              command.type === 'success' ? 'bg-green-500/20' : 'bg-yellow-500/20'
            }`}
          >
            {command.type === 'success' ? (
              <Check className="h-4 w-4 text-green-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-yellow-400" />
            )}
            <span className="flex-1">{command.message}</span>
            <span className="text-xs opacity-50">
              {command.timestamp.toLocaleTimeString()}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}