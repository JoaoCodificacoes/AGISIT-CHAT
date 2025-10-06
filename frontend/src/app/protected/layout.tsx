"use client";

import { SocketProvider } from "../components/SocketProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const [token, setToken] = useState<string | null>(null);

    useEffect(() => {
        const t = sessionStorage.getItem("token");
        if (!t) {
            router.replace("/login"); // TODO verify if this condition is needed
        } else {
            setToken(t);
        }
    }, [router]);

    if (!token) return <p>Loading...</p>;

    return (
        <SocketProvider token={token}>
            {children}
        </SocketProvider>
    );
}
