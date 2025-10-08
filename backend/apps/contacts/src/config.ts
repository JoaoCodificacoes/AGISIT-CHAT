import {DEFAULTS, makeDbUrl} from '@common/config';
const contactsHost =
    process.env.CONTACTS_HOST || (process.env.NODE_ENV === 'docker' ? 'contacts' : 'localhost');

export const CONFIG = {
    ...DEFAULTS,
    CONTACTS_DB_URL: makeDbUrl('CONTACTS'),
    CONTACTS_HOST: contactsHost
};
