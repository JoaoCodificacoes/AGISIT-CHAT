import { useState, useEffect, useCallback } from 'react';
import { groupsApi } from '../../lib/api';
import { useSocket } from "../components/SocketProvider";

interface Group {
    id: number;
    name: string;
    creatorId: number;
    members: { userId: number }[];
    createdAt: string;
    updatedAt: string;
}

interface UseGroupsResult {
    groups: Group[];
    createGroup: (name: string, contactIds: number[]) => Promise<void>;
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
            showToast(err.message || 'Failed to load groups.');
        }
    }, [getToken, showToast]);


    const createGroup = useCallback(async (name: string, contactIds: number[]) => {
        const token = getToken();
        if (!token) return;

        try {
            await groupsApi.create(token, { name, contactIds });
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

            setGroups(prev => prev.filter(g => g.id !== groupId));
            showToast('You have left the group.');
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

        const handleNewGroup = (group: Group) => {
            setGroups(prev => {

                if (prev.some(existingGroup => existingGroup.id === group.id)) {
                    return prev;
                }

                return [group, ...prev];
            });
        };

        socket.on('groups:new', handleNewGroup);

        return () => {
            socket.off('groups:new', handleNewGroup);
        };
    }, [socket]);

    return {
        groups,
        createGroup,
        leaveGroup,
    };
}