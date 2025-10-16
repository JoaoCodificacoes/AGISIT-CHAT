"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { LoadingComponent } from "./LoadingComponent";
import { usePathname } from 'next/navigation';

const SocketContext = createContext<Socket | null>(null);

export const SocketProvider = ({ token, children }: { token: string | null; children: React.ReactNode }) => {
    const socketRef = useRef<Socket | null>(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        if (!token || socketRef.current) return;

        const socketInstance = io(process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001/api", {
            auth: { token },
            transports: ["websocket"],
            retries: 3,
            ackTimeout: 1000,
        });

        socketRef.current = socketInstance;

        socketInstance.on("connect", () => {
            console.log("Socket connected");
            setConnected(true);
        });

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected");
            setConnected(false);
        });

        socketInstance.on("connect_error", (err) => {
            console.error(`Connection failed: ${err.message}`);
            setConnected(false);
        });

        return () => {
            socketInstance.disconnect();
            socketRef.current = null;
        };
    }, [token, ]);

    const socketValue = connected ? socketRef.current : null;

    return (
        <SocketContext.Provider value={socketValue}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
