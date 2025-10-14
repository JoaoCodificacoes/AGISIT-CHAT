'use client';

import React from "react";
import { SiteHeader } from "@/components/SiteHeader";

export default function AppLayout({ children }: { children: React.ReactNode }) {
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