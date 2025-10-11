const BUILD_TIME_BASE = process.env.NEXT_PUBLIC_API_BASE;

export const GATEWAY_BASE =
    // 1. Try to read from the dynamic window object (Kubernetes)
    typeof window !== 'undefined' && window.__RUNTIME_CONFIG__?.NEXT_PUBLIC_API_BASE
        ? window.__RUNTIME_CONFIG__.NEXT_PUBLIC_API_BASE
        // 2. Fallback to the build-time value (Local Dev, Docker build)
        : BUILD_TIME_BASE;


if (typeof GATEWAY_BASE === 'undefined') {
    console.error("GATEWAY_BASE is undefined. Check your environment variable settings.");

}


async function request(path: string, opts: RequestInit = {}) {
    console.log(`Request: ${opts.method || 'GET'} ${GATEWAY_BASE}${path}`);
    if (opts.body) console.log(`Request body: ${opts.body}`);
    if (opts.headers) console.log(`Request headers: ${JSON.stringify(opts.headers)}`);

    const res = await fetch(`${GATEWAY_BASE}${path}`, {
        ...opts,
        headers: {
            'Content-Type': 'application/json',
            ...(opts.headers || {}),
        },
    });

    const text = await res.text();
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        data = text;
    }

    if (!res.ok) {
        console.error(`Response error: ${res.status} ${res.statusText}`, data);


        let errorMessage = 'API request failed';

        if (typeof data === 'object' && data !== null && data.message) {

            errorMessage = data.message;
        } else if (typeof data === 'string' && data.length > 0) {
            errorMessage = data;
        }

        throw new Error(errorMessage);
    }

    console.log(`Response: ${res.status} ${res.statusText}`, data);
    return data;
}

// Auth endpoints
export const authApi = {
    me: (token: string) => request('/auth/me', {headers: {Authorization: `Bearer ${token}`}}),
    login: (email: string, password: string) =>
        request('/auth/login', {method: 'POST', body: JSON.stringify({email, password})}),
    register: (email: string, password: string) =>
        request('/auth/register', {method: 'POST', body: JSON.stringify({email, password})}),
    logout: (token: string) =>
        request('/auth/logout', {method: 'POST', headers: {Authorization: `Bearer ${token}`}}),
};

// Contacts endpoints
export const contactsApi = {
    list: (token: string) => request('/contacts', {headers: {Authorization: `Bearer ${token}`}}),
    add: (token: string, email: string) =>
        request('/contacts', {
            method: 'POST',
            headers: {Authorization: `Bearer ${token}`},
            body: JSON.stringify({email})
        }),
    remove: (token: string, id: number) =>
        request(`/contacts/${id}`, {method: 'DELETE', headers: {Authorization: `Bearer ${token}`}}),
};

// Users endpoints
export const usersApi = {
    me: (token: string) => request('/users/me', {headers: {Authorization: `Bearer ${token}`}}),
};

// Messages endpoints
export const messagesApi = {

    list: (token: string, chatType: 'contact' | 'group', chatId: number) => {
        const url = `/messages/${chatType}/${chatId}`;
        return request(url, { headers: { Authorization: `Bearer ${token}` } });
    },


    send: (token: string, content: string, contactId?: number, groupId?: number) => {
        const payload = { content, contactId, groupId };
        return request('/messages', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload),
        });
    },
};


export const groupsApi = {
    list: (token: string) => request('/groups', {headers: {Authorization: `Bearer ${token}`}}),
    create: (token: string, data: { name: string; contactIds: number[] }) =>
        request('/groups', {method: 'POST', headers: {Authorization: `Bearer ${token}`}, body: JSON.stringify(data)}),
    leave: (token: string, groupId: number) =>
        request(`/groups/${groupId}/leave`, {
            method: 'POST',
            headers: {Authorization: `Bearer ${token}`},
        }),
};
