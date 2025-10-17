import {Injectable} from '@nestjs/common';
import {BaseMetricsService, MetricsConfig} from '@common/metrics/metrics.service';
import {Counter, Histogram} from 'prom-client';

const USERS_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'users_microservice',
    defaultLabels: {service: 'Users'},
};

@Injectable()
export class UsersMetricsService extends BaseMetricsService {
    public readonly createUserAttemptsTotal: Counter<string>;
    public readonly findByIdAttemptsTotal: Counter<string>;
    public readonly findByEmailAttemptsTotal: Counter<string>;

    public readonly createUserDurationSeconds: Histogram<string>;

    constructor() {
        super(USERS_METRICS_CONFIG);

        this.createUserAttemptsTotal = new Counter({
            name: `${this.serviceName}_create_user_attempts_total`,
            help: 'Total number of attempts to create a user.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.findByIdAttemptsTotal = new Counter({
            name: `${this.serviceName}_find_by_id_attempts_total`,
            help: 'Total number of attempts to find a user by ID.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.findByEmailAttemptsTotal = new Counter({
            name: `${this.serviceName}_find_by_email_attempts_total`,
            help: 'Total number of attempts to find a user by email.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.createUserDurationSeconds = new Histogram({
            name: `${this.serviceName}_create_user_duration_seconds`,
            help: 'Time taken to create a new user (including hashing and DB insert).',
            labelNames: ['status'],
            buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1.0, 2.0],
            registers: [this.registry],
        });
    }

    recordCreateUser(status: 'success' | 'email_conflict' | 'failure') {
        this.createUserAttemptsTotal.inc({status});
    }

    recordFindById(status: 'success' | 'not_found' | 'failure') {
        this.findByIdAttemptsTotal.inc({status});
    }

    recordFindByEmail(status: 'success' | 'not_found' | 'failure') {
        this.findByEmailAttemptsTotal.inc({status});
    }
}
