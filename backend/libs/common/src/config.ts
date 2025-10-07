import { config } from 'dotenv';
import { join } from 'path';
import { existsSync } from 'node:fs';

const fallbackEnvPath = join(__dirname, '../../../../.env');
console.log("Loading .env from:", fallbackEnvPath);

config({ path: fallbackEnvPath });

// Helper to read required env vars
function getRequiredEnvVar(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

// Helper to parse numbers safely
function getRequiredNumberEnvVar(key: string): number {
    const value = getRequiredEnvVar(key);
    const n = Number(value);
    if (isNaN(n)) {
        throw new Error(`Environment variable ${key} must be a number, got: ${value}`);
    }
    return n;
}

// Build a DB URL from env vars with prefix (e.g. USERS, CONTACTS, MESSAGES, AUTH)
function makeDbUrl(prefix: string): string {
    const user = getRequiredEnvVar(`${prefix}_DB_USER`);
    const pass = getRequiredEnvVar(`${prefix}_DB_PASSWORD`);
    const host = getRequiredEnvVar(`${prefix}_DB_HOST`);
    const port = getRequiredEnvVar(`${prefix}_DB_PORT`);
    const name = getRequiredEnvVar(`${prefix}_DB_NAME`);
    return `postgresql://${user}:${pass}@${host}:${port}/${name}`;
}



const usersHost =
    process.env.USERS_HOST || (process.env.NODE_ENV === 'docker' ? 'users' : 'localhost');

const contactsHost =
    process.env.CONTACTS_HOST || (process.env.NODE_ENV === 'docker' ? 'contacts' : 'localhost');

const messagesHost =
    process.env.MESSAGES_HOST || (process.env.NODE_ENV === 'docker' ? 'messages' : 'localhost');

const authHost =
    process.env.AUTH_HOST || (process.env.NODE_ENV === 'docker' ? 'auth' : 'localhost');

const redisHost =
    process.env.REDIS_HOST || (process.env.NODE_ENV === 'docker' ? 'redis' : '127.0.0.1');

const redisPort = getRequiredNumberEnvVar('REDIS_PORT');

const redisUrl = process.env.REDIS_URL || `redis://${redisHost}:${redisPort}`;

export const CONFIG = {
    // Ports
    USERS_PORT: getRequiredNumberEnvVar('USERS_PORT'),
    AUTH_PORT: getRequiredNumberEnvVar('AUTH_PORT'),
    CONTACTS_PORT: getRequiredNumberEnvVar('CONTACTS_PORT'),
    MESSAGES_PORT: getRequiredNumberEnvVar('MESSAGES_PORT'),
    GATEWAY_PORT: getRequiredNumberEnvVar('GATEWAY_PORT'),
    REDIS_PORT: getRequiredNumberEnvVar('REDIS_PORT'),

    // Hosts
    AUTH_HOST: authHost,
    USERS_HOST: usersHost,
    CONTACTS_HOST: contactsHost,
    MESSAGES_HOST: messagesHost,
    REDIS_HOST: redisHost,
    REDIS_URL : redisUrl,

    // Databases (per service)
    USERS_DB_URL: makeDbUrl('USERS'),
    CONTACTS_DB_URL: makeDbUrl('CONTACTS'),
    MESSAGES_DB_URL: makeDbUrl('MESSAGES'),

    // JWT
    JWT_SECRET: getRequiredEnvVar('JWT_SECRET'),
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
};
