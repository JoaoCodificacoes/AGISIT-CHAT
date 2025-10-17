import { Injectable } from '@nestjs/common';
import { BaseMetricsService, MetricsConfig } from '@common/metrics/metrics.service';
import { Counter, Histogram } from 'prom-client';

const CONTACTS_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'contacts_microservice',
    defaultLabels: { service: 'Contacts' },
};

@Injectable()
export class ContactsMetricsService extends BaseMetricsService {
    // Metrics for public methods
    public readonly listContactsAttemptsTotal: Counter<string>;
    public readonly listContactsDurationSeconds: Histogram<string>;

    public readonly addContactAttemptsTotal: Counter<string>;
    public readonly addContactDurationSeconds: Histogram<string>;

    public readonly removeContactAttemptsTotal: Counter<string>;
    public readonly removeContactDurationSeconds: Histogram<string>;

    public readonly resolveUserIdsAttemptsTotal: Counter<string>;
    public readonly resolveUserIdsDurationSeconds: Histogram<string>;

    public readonly getContactOtherEmailAttemptsTotal: Counter<string>;
    public readonly getContactOtherEmailDurationSeconds: Histogram<string>;

    // Metrics for internal methods
    public readonly getUserByIdAttemptsTotal: Counter<string>;
    public readonly getUserByIdDurationSeconds: Histogram<string>;

    public readonly getUserByEmailAttemptsTotal: Counter<string>;
    public readonly getUserByEmailDurationSeconds: Histogram<string>;

    constructor() {
        super(CONTACTS_METRICS_CONFIG);
        const defaultBuckets = [0.01, 0.05, 0.1, 0.3, 0.5, 1.0, 2.0];

        this.listContactsAttemptsTotal = new Counter({
            name: `${this.serviceName}_list_contacts_attempts_total`,
            help: 'Total number of attempts to list a contact.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.listContactsDurationSeconds = new Histogram({
            name: `${this.serviceName}_list_contacts_duration_seconds`,
            help: 'Time taken to list all contacts for a user.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.addContactAttemptsTotal = new Counter({
            name: `${this.serviceName}_add_contact_attempts_total`,
            help: 'Total number of attempts to add a contact.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.addContactDurationSeconds = new Histogram({
            name: `${this.serviceName}_add_contact_duration_seconds`,
            help: 'Time taken to add a contact.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.removeContactAttemptsTotal = new Counter({
            name: `${this.serviceName}_remove_contact_attempts_total`,
            help: 'Total number of attempts to remove a contact.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.removeContactDurationSeconds = new Histogram({
            name: `${this.serviceName}_remove_contact_duration_seconds`,
            help: 'Time taken to remove a contact.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.resolveUserIdsAttemptsTotal = new Counter({
            name: `${this.serviceName}_resolve_user_ids_attempts_total`,
            help: 'Total number of attempts to resolve user ids.', // TODO better description
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.resolveUserIdsDurationSeconds = new Histogram({
            name: `${this.serviceName}_resolve_user_ids_duration_seconds`,
            help: 'Time taken to resolve user ids.',  // TODO better description
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getContactOtherEmailAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_contact_other_email_attempts_total`,
            help: 'Total number of attempts to get the email of the other person of the contact.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getContactOtherEmailDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_contact_other_email_duration_seconds`,
            help: 'Time taken to get the email of the other person of the contact.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getUserByIdAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_user_by_id_attempts_total`,
            help: 'Total number of attempts to get a user by ID.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getUserByIdDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_user_by_id_duration_seconds`,
            help: 'Time taken to get a user by ID.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getUserByEmailAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_user_by_email_attempts_total`,
            help: 'Total number of attempts to get a user by email.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getUserByEmailDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_user_by_email_duration_seconds`,
            help: 'Time taken to get a user by email.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

    }

    recordListContacts(status: 'success' | 'failure' | 'failure_to_retrieve_email') {
        this.listContactsAttemptsTotal.inc({ status });
    }

    recordAddContact(status: 'success' | 'failure' | 'email_not_registered' | 'user_not_found' | 'target_is_the_same_as_user') {
        this.addContactAttemptsTotal.inc({ status });
    }

    recordRemoveContact(status: 'success' | 'not_found_or_unauthorized') {
        this.removeContactAttemptsTotal.inc({ status });
    }

    recordResolveUserIds(status: 'success' | 'failure') {
        this.resolveUserIdsAttemptsTotal.inc({ status });
    }

    recordGetContactOtherEmail(status: 'success' | 'failure' | 'not_found_or_unauthorized') {
        this.getContactOtherEmailAttemptsTotal.inc({ status });
    }

    recordGetUserById(status: 'success' | 'failure') {
        this.getUserByIdAttemptsTotal.inc({ status });
    }

    recordGetUserByEmail(status: 'success' | 'failure' ) {
        this.getUserByEmailAttemptsTotal.inc({ status });
    }
}
