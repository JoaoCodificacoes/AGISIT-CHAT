import { useState, useEffect, useCallback } from 'react';
import { groupsApi } from '../../lib/api';
import { useSocket } from "../components/SocketProvider";

interface Group {
    id: number;
    name: string;
    creatorId: number;
    members: { userId: number }[];
    createdAt: string;
}

interface UseGroupsResult {
    groups: Group[];
    createGroup: (name: string, memberIds: number[]) => Promise<void>;
    leaveGroup: (groupId: number) => Promise<void>;
}

export function useGroups(isAuthenticated: boolean, showToast: (message: string) => void): UseGroupsResult {
    const [groups, setGroups] = useState<Group[]>([]);
    const socket = useSocket();

    const getToken = useCallback(() => sessionStorage.getItem('token'), []);


    const fetchGroups = useCallback(async () => {
        const token = getToken();
        if (!token) return;

        try {
            const data = await groupsApi.list(token);
            setGroups(data);
        } catch (err: any) {
            console.error('[useGroups] Error fetching groups:', err);
            showToast(err.message || 'Failed to load groups.');
        }
    }, [getToken, showToast]);


    const createGroup = useCallback(async (name: string, memberIds: number[]) => {
        const token = getToken();
        if (!token) return;

        try {
            const newGroup = await groupsApi.create(token, { name, memberIds });
            setGroups(prev => {
                if (prev.some(g => g.id === newGroup.id)) return prev;
                return [newGroup, ...prev];
            });
        } catch (err: any) {
            showToast(err.message || 'Error creating group');
            throw err;
        }
    }, [getToken, showToast]);



    const leaveGroup = useCallback(async (groupId: number) => {
        const token = getToken();
        if (!token) return;

        try {
            await groupsApi.leave(token, groupId);
            setGroups(prev => prev.filter(g => g.id !== groupId)); // remove locally
        } catch (err: any) {
            showToast(err.message || 'Error leaving group');
        }
    }, [getToken, showToast]);


    useEffect(() => {
        if (isAuthenticated) {
            fetchGroups();
        } else {
            setGroups([]);
        }
    }, [isAuthenticated, fetchGroups]);


    useEffect(() => {
        if (!socket) return;

        socket.on('groups:new', (group: Group) => {
            setGroups(prev => [group, ...prev]);
        });

        return () => {
            socket?.off('groups:new');

        };
    }, [socket]);

    return {
        groups,
        createGroup,
        leaveGroup,
    };
}
