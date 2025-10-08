import {DEFAULTS, getRequiredEnvVar, getRequiredNumberEnvVar} from '@common/config';


export const CONFIG = {
    ...DEFAULTS,
    JWT_SECRET: getRequiredEnvVar('JWT_SECRET'),
    JWT_EXPIRES_IN: getRequiredEnvVar('JWT_EXPIRES_IN'),
    GATEWAY_PORT: getRequiredNumberEnvVar('GATEWAY_PORT'),
};
