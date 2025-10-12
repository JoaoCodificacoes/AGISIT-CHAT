"use client";

import { SocketProvider } from "../components/SocketProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {LoadingComponent} from "../components/LoadingComponent";
import DefaultLayout from "../components/layouts/DefaultLayout";
import {useAuthStatus} from "../hooks/useAuthStatus";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const [token, setToken] = useState<string | null>(null);
    const protectedNavButtons = [
        { href: "/protected", label: "Protected" },
        { href: "/", label: "Logout" },
    ];

    useEffect(() => {
        const t = sessionStorage.getItem("token");
        if (!t) {
            router.replace("/login"); // TODO verify if this condition is needed
        } else {
            setToken(t);
        }
    }, [router]);

    if (!token) return <LoadingComponent />;

    return (
        <SocketProvider token={token}>
            <DefaultLayout navButtons={protectedNavButtons}>{children}</DefaultLayout>
        </SocketProvider>
    );
}
