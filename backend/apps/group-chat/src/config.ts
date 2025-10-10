import {DEFAULTS, makeDbUrl} from '@common/config';
const groupsHost =
    process.env.GROUPS_HOST || (process.env.NODE_ENV === 'docker' ? 'groups' : 'localhost');

export const CONFIG = {
    ...DEFAULTS,
    GROUPS_DB_URL: makeDbUrl('GROUPS'),
    GROUPS_HOST: groupsHost,
};