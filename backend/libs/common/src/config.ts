import { config } from 'dotenv';
import { join } from 'path';

const fallbackEnvPath = join(__dirname, '../../../../.env');
console.log("Loading .env from:", fallbackEnvPath);

// This remains the same to load a local .env file if available
config({ path: fallbackEnvPath });

// --- NEW OPTIONAL HELPERS ---

// Helper to read optional env vars, returns undefined if missing
function getOptionalEnvVar(key: string): string | undefined {
    return process.env[key];
}

// Helper to read optional number env vars, returns undefined or falls back to a default value if missing or invalid
function getOptionalNumberEnvVar(key: string, defaultValue?: number): number | undefined {
    const value = getOptionalEnvVar(key);
    if (!value) {
        return defaultValue;
    }
    const n = Number(value);
    if (isNaN(n)) {
        console.warn(`Environment variable ${key} must be a number, got: ${value}. Using default: ${defaultValue}`);
        return defaultValue;
    }
    return n;
}

// Build a DB URL from env vars with prefix, returns undefined if primary vars are missing
function makeOptionalDbUrl(prefix: string): string | undefined {
    // Check for the primary required variable. If it's missing, assume DB URL is optional.
    const user = getOptionalEnvVar(`${prefix}_DB_USER`);
    if (!user) {
        return undefined; // DB URL is not configured
    }

    // If the user is present, attempt to construct the URL with potentially optional components
    const pass = getOptionalEnvVar(`${prefix}_DB_PASSWORD`) || ''; // Use empty string if pass is missing
    const host = getOptionalEnvVar(`${prefix}_DB_HOST`) || 'localhost';
    const port = getOptionalEnvVar(`${prefix}_DB_PORT`) || '5432';
    const name = getOptionalEnvVar(`${prefix}_DB_NAME`) || prefix.toLowerCase(); // Fallback to service name

    return `postgresql://${user}:${pass}@${host}:${port}/${name}`;
}

// --- CONFIGURATION ---

// Set sensible defaults where the old code was required
const DEFAULT_GATEWAY_PORT = 4000;
const DEFAULT_REDIS_PORT = 6379;

const usersHost =
    getOptionalEnvVar('USERS_HOST') || (process.env.NODE_ENV === 'docker' ? 'users' : 'localhost');

const contactsHost =
    getOptionalEnvVar('CONTACTS_HOST') || (process.env.NODE_ENV === 'docker' ? 'contacts' : 'localhost');

const messagesHost =
    getOptionalEnvVar('MESSAGES_HOST') || (process.env.NODE_ENV === 'docker' ? 'messages' : 'localhost');

const authHost =
    getOptionalEnvVar('AUTH_HOST') || (process.env.NODE_ENV === 'docker' ? 'auth' : 'localhost');

const redisHost =
    getOptionalEnvVar('REDIS_HOST') || (process.env.NODE_ENV === 'docker' ? 'redis' : '127.0.0.1');

const redisPort = getOptionalNumberEnvVar('REDIS_PORT', DEFAULT_REDIS_PORT) as number;

const redisUrl = getOptionalEnvVar('REDIS_URL') || `redis://${redisHost}:${redisPort}`;

export const CONFIG = {
    // Ports - Now uses sensible defaults
    GATEWAY_PORT: getOptionalNumberEnvVar('GATEWAY_PORT', DEFAULT_GATEWAY_PORT) as number,
    REDIS_PORT: redisPort,

    // Hosts - Now uses runtime or docker fallbacks
    AUTH_HOST: authHost,
    USERS_HOST: usersHost,
    CONTACTS_HOST: contactsHost,
    MESSAGES_HOST: messagesHost,
    REDIS_HOST: redisHost,
    REDIS_URL : redisUrl,

    // Databases (per service) - Now completely optional
    USERS_DB_URL: makeOptionalDbUrl('USERS'),
    CONTACTS_DB_URL: makeOptionalDbUrl('CONTACTS'),
    MESSAGES_DB_URL: makeOptionalDbUrl('MESSAGES'),

    // JWT - Now returns undefined if secret is missing
    JWT_SECRET: getOptionalEnvVar('JWT_SECRET'),
    JWT_EXPIRES_IN: getOptionalEnvVar('JWT_EXPIRES_IN'),
};