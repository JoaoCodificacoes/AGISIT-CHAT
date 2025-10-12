'use client';

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { SocketProvider } from "@/components/SocketProvider";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { LoadingComponent } from "@/components/LoadingComponent";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { isAuthenticated, loading, token } = useAuthStatus();

    useEffect(() => {

        if (!loading && !isAuthenticated) {
            router.replace("/");
        }
    }, [loading, isAuthenticated, router]);


    if (loading || !isAuthenticated) {
        return <LoadingComponent />;
    }


    return (
        <SocketProvider token={token!}>
            {children}
        </SocketProvider>
    );
}