
import { useState, useCallback } from 'react';

interface UseToastResult {
    toast: string | null;
    toastVisible: boolean;
    showToast: (message: string) => void;
}


export function useToast(): UseToastResult {
    const [toast, setToast] = useState<string | null>(null);
    const [toastVisible, setToastVisible] = useState(false);

    const showToast = useCallback((message: string) => {
        setToast(message);
        setToastVisible(true);

        setTimeout(() => setToastVisible(false), 2500);


        setTimeout(() => setToast(null), 3000);
    }, []);

    return {
        toast,
        toastVisible,
        showToast,
    };
}