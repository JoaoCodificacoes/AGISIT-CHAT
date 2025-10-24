'use client';

import Link from "next/link";
import { useAuthStatus } from "@/hooks/useAuthStatus";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {NotificationPopup} from "@/components/NotificationsPopup";
import {useNotifications} from "@/hooks/useNotifications";
import {useCallback, useEffect, useRef, useState} from "react";
import {useSocket} from "@/components/SocketProvider";

export function SiteHeader() {
    const { isAuthenticated, logout, loading: authLoading } = useAuthStatus();
    const socket = useSocket();
    const { notifications, clearNotifications, readNotifications, askNotifications, loading: notificationsLoading} = useNotifications();
    const [hasOpenNotificationsPopup, setHasOpenNotificationsPopup] = useState<boolean>(false);

    const askedRef = useRef(false);

    const openNotificationPopupAction = useCallback(() => {
        readNotifications();
        setHasOpenNotificationsPopup(true);
    }, [readNotifications]);

    useEffect(() => {
        setHasOpenNotificationsPopup(false);
        askedRef.current = false;
    }, [logout]);

    useEffect(() => {
        if (authLoading || notificationsLoading) return;
        if (!isAuthenticated) {
            clearNotifications();
        }
        else if (socket && notifications.length <= 0 && !askedRef.current) {
            askNotifications();
            askedRef.current = true;
        }
    }, [isAuthenticated, socket, authLoading, notificationsLoading]);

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
                                <NotificationPopup
                                    notifications={notifications}
                                    openAction={openNotificationPopupAction}
                                    hasOpened={hasOpenNotificationsPopup}
                                />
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