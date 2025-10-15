import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {authApi} from "@/lib/api";


interface AuthUser {
    id: number;
    email: string;
}


interface AuthStatus {
    user: AuthUser | null;
    isAuthenticated: boolean;
    loading: boolean;
    token: string | null;
    logout: () => void;
    fetchUser: () => Promise<void>;
}

export function useAuthStatus(): AuthStatus {
    const router = useRouter();
    const pathname = usePathname();

    // 3. Add state to hold the full user object
    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const logout = useCallback(() => {
        sessionStorage.removeItem('token');
        setUser(null); // Clear the user object on logout
        setToken(null);
        router.replace('/');
    }, [router]);

    const fetchUser = useCallback(async () => {
        const storedToken = sessionStorage.getItem('token');
        setLoading(true);

        if (!storedToken) {
            setLoading(false);
            setUser(null);
            setToken(null);
            return;
        }

        if (token === storedToken && user) { // Optimize to avoid refetching if token hasn't changed
            setLoading(false);
            return;
        }

        setToken(storedToken);

        try {
            const data = await authApi.me(storedToken);
            setUser({email: data.email, id: data.userId});
        } catch (err) {
            console.error('[useAuthStatus] Token validation failed:', err);
            logout();
        } finally {
            setLoading(false);
        }
    }, [logout, token, user]);

    useEffect(() => {
        fetchUser();
    }, [fetchUser, pathname]);

    return {
        user,
        loading,
        isAuthenticated: !!user,
        token,
        logout,
        fetchUser,
    };
}