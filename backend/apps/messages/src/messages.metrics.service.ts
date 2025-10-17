import {Injectable} from '@nestjs/common';
import {BaseMetricsService, MetricsConfig} from '@common/metrics/metrics.service';
import {Counter, Histogram} from 'prom-client';

const MESSAGES_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'messages_microservice',
    defaultLabels: {service: 'Messages'},
};

@Injectable()
export class MessagesMetricsService extends BaseMetricsService {
    // Metrics for public methods
    public readonly sendMessageAttemptsTotal: Counter<string>;
    public readonly sendMessageDurationSeconds: Histogram<string>;

    public readonly listMessagesAttemptsTotal: Counter<string>;
    public readonly listMessagesDurationSeconds: Histogram<string>;

    // Metrics for internal methods
    public readonly validateContactAttemptsTotal: Counter<string>;
    public readonly validateContactDurationSeconds: Histogram<string>;

    public readonly validateGroupMembershipAttemptsTotal: Counter<string>;
    public readonly validateGroupMembershipDurationSeconds: Histogram<string>;

    constructor() {
        super(MESSAGES_METRICS_CONFIG);
        const defaultBuckets = [0.01, 0.05, 0.1, 0.3, 0.5, 1.0, 2.0];

        this.sendMessageAttemptsTotal = new Counter({
            name: `${this.serviceName}_send_message_attempts_total`,
            help: 'Total number of attempts to send a message.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.sendMessageDurationSeconds = new Histogram({
            name: `${this.serviceName}_send_message_duration_seconds`,
            help: 'Time taken to send a message (including validation and DB insert).',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.listMessagesAttemptsTotal = new Counter({
            name: `${this.serviceName}_list_messages_attempts_total`,
            help: 'Total number of attempts to list messages for a contact.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.listMessagesDurationSeconds = new Histogram({
            name: `${this.serviceName}_list_messages_duration_seconds`,
            help: 'Time taken to list all messages for a contact.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.validateContactAttemptsTotal = new Counter({
            name: `${this.serviceName}_validate_contact_attempts_total`,
            help: 'Total number of attempts to validate contact ownership for a user.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.validateContactDurationSeconds = new Histogram({
            name: `${this.serviceName}_validate_contact_duration_seconds`,
            help: 'Time taken to validate contact ownership for a user.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.validateGroupMembershipAttemptsTotal = new Counter({
            name: `${this.serviceName}_validate_group_membership_attempts_total`,
            help: 'Total number of attempts to validate group membership for a user.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.validateGroupMembershipDurationSeconds = new Histogram({
            name: `${this.serviceName}_validate_group_membership_duration_seconds`,
            help: 'Time taken to validate group membership for a user.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

    }

    recordSendMessage(status: 'success' | 'failure' | 'invalid_contact') {
        this.sendMessageAttemptsTotal.inc({status});
    }

    recordListMessages(status: 'success' | 'failure' | 'invalid_contact') {
        this.listMessagesAttemptsTotal.inc({status});
    }

    recordValidateContact(status: 'success' | 'failure') {
        this.validateContactAttemptsTotal.inc({status});
    }

    recordValidateGroupMembership(status: 'success' | 'failure') {
        this.validateGroupMembershipAttemptsTotal.inc({status});
    }
}
