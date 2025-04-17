'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface RaspberryPiContextType {
    piName: string;
    piIP: string;
    setPiName: (name: string) => void;
    setPiIP: (ip: string) => void;
}

const RaspberryPiContext = createContext<RaspberryPiContextType | undefined>(undefined);

export function RaspberryPiProvider({ children }: { children: ReactNode }) {
    const [piName, setPiName] = useState('Bulldozer');
    const [piIP, setPiIP] = useState('192.168.179.22');

    return (
        <RaspberryPiContext.Provider value={{ piName, piIP, setPiName, setPiIP }}>
        {children}
        </RaspberryPiContext.Provider>
    );
}

export function useRaspberryPi() {
    const context = useContext(RaspberryPiContext);
    if (context === undefined) {
        throw new Error('useRaspberryPi must be used within a RaspberryPiProvider');
    }
    return context;
} 