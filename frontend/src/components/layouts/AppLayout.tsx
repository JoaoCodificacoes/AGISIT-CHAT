'use client';

import React from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SocketProvider } from "@/components/SocketProvider";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import {LoadingComponent} from "@/components/LoadingComponent";

function AppLayoutContent({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex flex-col min-h-screen">
            <SiteHeader />

            <main className="flex-grow">
                    {children}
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
    const { token, isAuthenticated, user } = useAuthStatus();

    return (
        <SocketProvider key={user?.id} token={token}>
            <AppLayoutContent>{children}</AppLayoutContent>
        </SocketProvider>
    );
}

