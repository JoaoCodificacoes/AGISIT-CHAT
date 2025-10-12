import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '../../lib/api';
import { useSocket } from '../components/SocketProvider';

interface AuthStatus {
    email: string | null;
    isAuthenticated: boolean;
    loading: boolean;
    logout: () => void;
    fetchUser: () => Promise<void>;
}


export function useAuthStatus(): AuthStatus {
    const router = useRouter();
    const socket = useSocket();
    const [email, setEmail] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const getToken = useCallback(() => sessionStorage.getItem('token'), []);

    const logout = useCallback(() => {
        sessionStorage.removeItem('token');
        setEmail(null);
        window.location.href = '/';
    }, []);

    const fetchUser = useCallback(async () => {
        const token = getToken();
        setLoading(true);

        if (!token) {
            console.log('[useAuthStatus] No token, redirecting to login');
            logout();
            return;
        }


        if (!socket) {
            console.log('[useAuthStatus] No socket, treating as unauthenticated');
            logout();
            return;
        }

        try {
            const data = await authApi.me(token);
            setEmail(data.email || null);
        } catch (err) {
            console.error('[useAuthStatus] Error fetching user profile:', err);
            logout();
        } finally {
            setLoading(false);
        }
    }, [getToken, logout, socket]);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    return {
        email,
        loading,
        isAuthenticated: !!email,
        logout,
        fetchUser,
    };
}