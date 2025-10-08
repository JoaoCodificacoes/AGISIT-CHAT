import {DEFAULTS, makeDbUrl} from '@common/config';
const usersHost =
    process.env.USERS_HOST || (process.env.NODE_ENV === 'docker' ? 'users' : 'localhost');

export const CONFIG = {
    ...DEFAULTS,
    USERS_DB_URL: makeDbUrl('USERS'),
    USERS_HOST: usersHost,
};
