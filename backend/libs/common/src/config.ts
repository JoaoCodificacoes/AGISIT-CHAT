import { config } from 'dotenv';
import { join } from 'path';
import {existsSync} from "node:fs";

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

// Determine DB host automatically
const dbHost = process.env.DB_HOST || (process.env.NODE_ENV === 'docker' ? 'db' : 'localhost');
// Hosts auto-detect
const authHost =
    process.env.AUTH_HOST || (process.env.NODE_ENV === 'docker' ? 'auth' : 'localhost');

const usersHost =
    process.env.USERS_HOST || (process.env.NODE_ENV === 'docker' ? 'users' : 'localhost');

const contactsHost =
    process.env.CONTACTS_HOST || (process.env.NODE_ENV === 'docker' ? 'contacts' : 'localhost');

const messagesHost =
    process.env.MESSAGES_HOST || (process.env.NODE_ENV === 'docker' ? 'messages' : 'localhost');

export const CONFIG = {
    // Ports
    USERS_PORT: getRequiredNumberEnvVar('USERS_PORT'),
    AUTH_PORT: getRequiredNumberEnvVar('AUTH_PORT'),
    CONTACTS_PORT: getRequiredNumberEnvVar('CONTACTS_PORT'),
    MESSAGES_PORT: getRequiredNumberEnvVar('MESSAGES_PORT'),
    GATEWAY_PORT: getRequiredNumberEnvVar('GATEWAY_PORT'),

    AUTH_HOST: authHost,
    USERS_HOST: usersHost,
    CONTACTS_HOST: contactsHost,
    MESSAGES_HOST: messagesHost,

    // Database
    DATABASE_URL: process.env.DATABASE_URL ||
        `postgres://${getRequiredEnvVar('POSTGRES_USER')}:${getRequiredEnvVar('POSTGRES_PASSWORD')}@${dbHost}:5432/${getRequiredEnvVar('POSTGRES_DB')}`,


    // JWT
    JWT_SECRET: getRequiredEnvVar('JWT_SECRET'),
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
};
