'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

type ConnectionContextType = {
  hasVideo: boolean;
  setHasVideo: (value: boolean) => void;
  isConnecting: boolean;
  setIsConnecting: (value: boolean) => void;
};

const ConnectionContext = createContext<ConnectionContextType | undefined>(undefined);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [hasVideo, setHasVideo] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  return (
    <ConnectionContext.Provider 
      value={{ 
        hasVideo, 
        setHasVideo, 
        isConnecting, 
        setIsConnecting 
      }}
    >
      {children}
    </ConnectionContext.Provider>
  );
}

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (context === undefined) {
    throw new Error('useConnection must be used within a ConnectionProvider');
  }
  return context;
} 