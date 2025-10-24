// typescript
import type { Config } from 'jest';

const config: Config = {
    roots: ['<rootDir>/apps', '<rootDir>/libs'],
    moduleFileExtensions: ['js', 'json', 'ts'],
    // Executa apenas arquivos dentro de pastas `/tests/` de cada microserviço
    testRegex: '(/tests/).*\\.(spec|test)\\.ts$',
    transform: {
        '^.+\\.(t|j)s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
    },
    collectCoverageFrom: ['apps/**/src/**/*.ts', 'libs/**/src/**/*.ts', '!**/*.spec.ts'],
    coverageDirectory: 'coverage',
    testEnvironment: 'node',
    moduleNameMapper: {
        '^@common/(.*)$': '<rootDir>/libs/common/src/$1',
    },
};

export default config;
