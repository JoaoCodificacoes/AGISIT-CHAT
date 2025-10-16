'use client';

import Link from "next/link";
import { useAuthStatus } from "@/hooks/useAuthStatus";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {NotificationPopup} from "@/components/NotificationsPopup";

export function SiteHeader() {
    const { isAuthenticated, logout } = useAuthStatus();

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container h-14 flex items-center justify-between">

            <Link href={isAuthenticated ? "/protected" : "/"} className="font-bold text-lg">
                    AGISIT Chat
                </Link>


                <div className="flex items-center gap-4">
                    <nav className="hidden md:flex items-center gap-2">
                        {isAuthenticated ? (
                            <>
                                <Button variant="ghost" asChild>
                                    <Link href="/protected">Dashboard</Link>
                                </Button>
                                <NotificationPopup />
                                <Button variant="outline" onClick={logout}>
                                    Sign Out
                                </Button>
                            </>
                        ) : (

                            <Button variant="ghost" asChild>
                                <Link href="/">Home</Link>
                            </Button>
                        )}
                    </nav>

                    <div className="flex items-center">
                        <ThemeToggle />
                    </div>
                </div>
            </div>
        </header>
    );
}