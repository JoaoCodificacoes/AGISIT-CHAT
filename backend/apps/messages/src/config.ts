import {DEFAULTS, makeDbUrl} from '@common/config';
const messagesHost =
    process.env.MESSAGES_HOST || (process.env.NODE_ENV === 'docker' ? 'messages' : 'localhost');

export const CONFIG = {
    ...DEFAULTS,
    MESSAGES_DB_URL: makeDbUrl('MESSAGES'),
    MESSAGES_HOST: messagesHost,
};
