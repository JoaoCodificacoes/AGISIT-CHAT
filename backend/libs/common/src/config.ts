import {config} from 'dotenv';
import {join} from 'path';
import {existsSync} from 'node:fs';

const fallbackEnvPath = join(__dirname, '../../../../.env');
console.log("Loading .env from:", fallbackEnvPath);

config({path: fallbackEnvPath});

// Helper to read required env vars
export function getRequiredEnvVar(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

// Helper to parse numbers safely
export function getRequiredNumberEnvVar(key: string): number {
    const value = getRequiredEnvVar(key);
    const n = Number(value);
    if (isNaN(n)) {
        throw new Error(`Environment variable ${key} must be a number, got: ${value}`);
    }
    return n;
}

// Build a DB URL from env vars with prefix (e.g. USERS, CONTACTS, MESSAGES, AUTH)
export function makeDbUrl(prefix: string): string {
    const user = getRequiredEnvVar(`${prefix}_DB_USER`);
    const pass = getRequiredEnvVar(`${prefix}_DB_PASSWORD`);
    const host = getRequiredEnvVar(`${prefix}_DB_HOST`);
    const port = getRequiredEnvVar(`${prefix}_DB_PORT`);
    const name = getRequiredEnvVar(`${prefix}_DB_NAME`);
    return `postgresql://${user}:${pass}@${host}:${port}/${name}`;
}


const redisHost =
    process.env.REDIS_HOST || (process.env.NODE_ENV === 'docker' ? 'redis' : '127.0.0.1');

const redisPort = getRequiredNumberEnvVar('REDIS_PORT');

const redisUrl = process.env.REDIS_URL || `redis://${redisHost}:${redisPort}`;

export const DEFAULTS = {
    REDIS_PORT: getRequiredNumberEnvVar('REDIS_PORT'),
    REDIS_HOST: redisHost,
    REDIS_URL: redisUrl,
    METRICS_PORT: getRequiredNumberEnvVar('METRICS_PORT'),

};
