"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

const SocketContext = createContext<Socket | null>(null);

export const SocketProvider = ({ token, children }: { token: string; children: React.ReactNode }) => {
    const [socket, setSocket] = useState<Socket | null>(null);

    useEffect(() => {
        if (!token) return;

        if (socket) {
            socket.disconnect();
            setSocket(null);
        }

        const socketInstance = io(process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001/api", { // TODO change this URL to the specific gateway one
            auth: { token },
            transports: ["websocket"],
            retries: 3,
            ackTimeout: 1000,
        });

        setSocket(socketInstance);

        socketInstance.on("connect", () =>
            console.log("Socket connected"));

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected");
        });

        socketInstance.on("connect_error", (err) => {
            console.error("Connection failed:", err.message);
            return;
        });

        return () => {
            socketInstance.disconnect();
            setSocket(null);
        };
    }, [token]);

    return (
        <SocketContext.Provider value={socket}>
            {socket ? children : <div>Loading...</div>}
        </SocketContext.Provider>
    );
};

export const useSocket = () =>
    useContext(SocketContext);
