'use client';

import React from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SocketProvider } from "@/components/SocketProvider";
import { useAuthStatus } from "@/hooks/useAuthStatus";

function AppLayoutContent({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex flex-col min-h-screen">
            <SiteHeader />

            <main className="flex-grow flex items-center justify-center">
                <div className="w-full max-w-7xl mx-auto px-6 -mt-56">
                    {children}
                </div>
            </main>

            <footer className="border-t">
                <div className="container py-4 text-center text-sm text-muted-foreground">
                    © {new Date().getFullYear()} AGISIT G28
                </div>
            </footer>
        </div>
    );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
    const { token } = useAuthStatus();

    if (!token) {
        // Token ainda não existe → renderiza layout sem socket
        return <AppLayoutContent>{children}</AppLayoutContent>;
    }

    // Só cria SocketProvider quando há token
    return (
        <SocketProvider key={token} token={token}>
            <AppLayoutContent>{children}</AppLayoutContent>
        </SocketProvider>
    );
}

