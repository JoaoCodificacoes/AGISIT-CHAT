'use client';

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {useNotifications} from "@/hooks/useNotifications";
import {useEffect} from "react";
import {useAuthStatus} from "@/hooks/useAuthStatus";
import {useSocket} from "@/components/SocketProvider";

export function NotificationPopup(){
    const {isAuthenticated, loading: authLoading} = useAuthStatus();
    const socket = useSocket();
    const { notifications, clearNotifications, readNotifications, askNotifications, loading: notificationsLoading} = useNotifications();

    useEffect(() => {
        if (authLoading || notificationsLoading) return;
        if (!isAuthenticated) {
            clearNotifications();
        }
        else if (socket && notifications.length <= 0) {
            askNotifications();
        }
    }, [isAuthenticated, socket, authLoading, notificationsLoading]);

    return (
        <Popover onOpenChange={(open) => open && readNotifications()}>
            <PopoverTrigger asChild>
                <Button variant="ghost" className="relative">
                    <Bell className="h-5 w-5" />
                    {notifications.length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full px-1">
                            {notifications.length}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-64">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="font-semibold text-sm">Notificações</h4>
                    {notifications.length > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={readNotifications}
                        >
                            Limpar
                        </Button>
                    )}
                </div>

                {notifications.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center">
                        Sem notificações.
                    </p>
                ) : (
                    <ul className="max-h-64 overflow-y-auto space-y-1">
                        {notifications.map((n, i) => (
                            <li key={i} className="text-sm border-b py-1 last:border-none">
                                {n}
                            </li>
                        ))}
                    </ul>
                )}
            </PopoverContent>
        </Popover>
    );
}
