import { Injectable } from '@nestjs/common';
import { BaseMetricsService, MetricsConfig } from '@common/metrics/metrics.service';
import { Counter, Histogram } from 'prom-client';

const AUTH_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'auth_microservice',
    defaultLabels: { service: 'Auth'},
};

@Injectable()
export class AuthMetricsService extends BaseMetricsService {

    public readonly registerAttemptsTotal: Counter<string>;
    public readonly loginAttemptsTotal: Counter<string>;
    public readonly loginDurationSeconds: Histogram<string>;



    constructor() {
        super(AUTH_METRICS_CONFIG);

        this.registerAttemptsTotal = new Counter({
            name: `${this.serviceName}_register_attempts_total`,
            help: 'Total number of user registration attempts.',
            labelNames: ['status'],
            registers: [this.registry],
        });


        this.loginAttemptsTotal = new Counter({
            name: `${this.serviceName}_login_attempts_total`,
            help: 'Total number of login attempts.',
            labelNames: ['status'],
            registers: [this.registry],
        });


        this.loginDurationSeconds = new Histogram({
            name: `${this.serviceName}_login_duration_seconds`,
            help: 'Duration of successful login processing (password check, JWT generation).',
            labelNames: ['status'],
            buckets: [0.01, 0.05, 0.1, 0.2, 0.5, 1.0, 2.0],
            registers: [this.registry],
        });
    }


    public recordRegisterAttempt(status: 'success' | 'failure'): void {
        this.registerAttemptsTotal.inc({ status });
    }

    public recordLoginAttempt(status: 'success' | 'invalid_credentials' | 'user_not_found'): void {
        this.loginAttemptsTotal.inc({ status });
    }
}