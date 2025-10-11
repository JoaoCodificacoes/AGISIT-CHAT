import { useState, useEffect, useCallback, useRef } from 'react';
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
    createGroup: (name: string, contactIds: number[]) => Promise<void>;
    leaveGroup: (groupId: number) => Promise<void>;
}

export function useGroups(isAuthenticated: boolean, showToast: (message: string) => void): UseGroupsResult {
    const [groups, setGroups] = useState<Group[]>([]);
    const socket = useSocket();

    // 1. Create a ref to hold a live reference to the groups state.
    const groupsRef = useRef(groups);

    // 2. This effect ensures the ref always has the latest version of the groups.
    useEffect(() => {
        groupsRef.current = groups;
    }, [groups]);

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
            const newGroup = await groupsApi.create(token, { name, contactIds });
            console.log('[API] Adding group from API response:', newGroup);
            setGroups(prev => {
                // This check handles the API response side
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

    // This effect sets up the socket listener.
    useEffect(() => {
        if (!socket) return;

        const handleNewGroup = (group: Group) => {
            console.log('[SOCKET] Received new group from WebSocket:', group);

            // 3. IMPORTANT: Read from the ref to get the *current* state, not a stale one.
            const currentGroups = groupsRef.current;

            if (currentGroups.some(existingGroup => existingGroup.id === group.id)) {
                console.log('[SOCKET] Duplicate detected. Ignoring.');
                return; // It's a duplicate, do nothing.
            }

            console.log('[SOCKET] New group detected. Adding to state.');
            // 4. Update the actual state to trigger a re-render.
            setGroups(prev => [group, ...prev]);
        };

        socket.on('groups:new', handleNewGroup);

        return () => {
            socket.off('groups:new', handleNewGroup);
        };
    }, [socket]); // This dependency array is correct.

    return {
        groups,
        createGroup,
        leaveGroup,
    };
}