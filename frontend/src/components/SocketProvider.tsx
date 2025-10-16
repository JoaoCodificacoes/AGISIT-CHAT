"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { LoadingComponent } from "./LoadingComponent";


console.log("[SocketLogger] Reading build-time NEXT_PUBLIC_API_BASE:", process.env.NEXT_PUBLIC_API_BASE);
const BUILD_TIME_BASE = process.env.NEXT_PUBLIC_API_BASE;

export const GATEWAY_BASE =
    typeof window !== 'undefined' && window.__RUNTIME_CONFIG__?.NEXT_PUBLIC_API_BASE
        ? window.__RUNTIME_CONFIG__.NEXT_PUBLIC_API_BASE
        : BUILD_TIME_BASE;


if (typeof window !== 'undefined' && window.__RUNTIME_CONFIG__?.NEXT_PUBLIC_API_BASE) {
    console.log("[SocketLogger] Using RUNTIME config for GATEWAY_BASE.");
} else {
    console.log("[SocketLogger] Using BUILD-TIME config for GATEWAY_BASE.");
}
console.log("[SocketLogger] Final GATEWAY_BASE URL:", GATEWAY_BASE);


if (typeof GATEWAY_BASE === 'undefined') {
    console.error("[SocketLogger] FATAL: GATEWAY_BASE is undefined. Connection will not be attempted.");
}
const SocketContext = createContext<Socket | null>(null);

export const SocketProvider = ({ token, children }: { token: string | null; children: React.ReactNode }) => {
    const socketRef = useRef<Socket | null>(null);
    const socketOutputRef = useRef<Socket | null>(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {

        console.log("[SocketLogger] useEffect triggered. Token present:", !!token, "Socket exists:", !!socketRef.current);

        if (!token || socketRef.current) {

            console.log("[SocketLogger] Skipping connection attempt (token missing or socket already exists).");
            return;
        }


        console.log(`[SocketLogger] Attempting to connect to: ${GATEWAY_BASE}`);
        const socketInstance = io(GATEWAY_BASE, {
            auth: { token },
            transports: ["websocket"],
            retries: 3,
            ackTimeout: 1000,
        });


        console.log("[SocketLogger] Socket instance created:", socketInstance);
        socketRef.current = socketInstance;

        socketInstance.on("connect", () => {
            console.log(`[SocketLogger] SUCCESS: Socket connected with ID: ${socketInstance.id}`);
            socketOutputRef.current = socketRef.current;
            setConnected(true);
        });

        socketInstance.on("disconnect", () => {
            console.warn("[SocketLogger] EVENT: Socket disconnected.");
            socketOutputRef.current = null;
            setConnected(false);
        });

        socketInstance.on("connect_error", (err) => {
            console.error("[SocketLogger] ERROR: Connection failed.", err);
            console.error(`[SocketLogger] Error message: ${err.message}`);
            socketOutputRef.current = null;
            setConnected(false);
        });

        return () => {
            console.log("[SocketLogger] Cleanup: Disconnecting socket.");
            socketInstance.disconnect();
            socketRef.current = null;
            socketOutputRef.current = null;
        };
    }, [token]);

    return (
        <SocketContext.Provider value={socketOutputRef.current}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);