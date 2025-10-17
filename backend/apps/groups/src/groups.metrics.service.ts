import { Injectable } from '@nestjs/common';
import { BaseMetricsService, MetricsConfig } from '@common/metrics/metrics.service';
import { Counter, Histogram } from 'prom-client';

const GROUPS_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'groups_microservice',
    defaultLabels: { service: 'Groups' },
};

@Injectable()
export class GroupsMetricsService extends BaseMetricsService {

    // Metrics for public methods
    public readonly createGroupAttemptsTotal: Counter<string>;
    public readonly createGroupDurationSeconds: Histogram<string>;

    public readonly listGroupsAttemptsTotal: Counter<string>;
    public readonly listGroupsDurationSeconds: Histogram<string>;

    public readonly getMembershipAttemptsTotal: Counter<string>;
    public readonly getMembershipListDurationSeconds: Histogram<string>;

    public readonly leaveGroupAttemptsTotal: Counter<string>;
    public readonly leaveGroupDurationSeconds: Histogram<string>;

    public readonly removeMemberAttemptsTotal: Counter<string>;
    public readonly removeMemberDurationSeconds: Histogram<string>;

    public readonly addMemberAttemptsTotal: Counter<string>;
    public readonly addMemberDurationSeconds: Histogram<string>;

    public readonly getMembershipListAttemptsTotal: Counter<string>;
    public readonly getMembershipDurationSeconds: Histogram<string>;

    public readonly getGroupNameAttemptsTotal: Counter<string>;
    public readonly getGroupNameDurationSeconds: Histogram<string>;

    // Metrics for internal methods
    public readonly validateUsersAttemptsTotal: Counter<string>;
    public readonly validateUsersDurationSeconds: Histogram<string>;

    constructor() {
        super(GROUPS_METRICS_CONFIG);
        const defaultBuckets = [0.01, 0.05, 0.1, 0.3, 0.5, 1.0, 2.0];

        this.createGroupAttemptsTotal = new Counter({
            name: `${this.serviceName}_create_group_attempts_total`,
            help: 'Total attempts to create a group.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.createGroupDurationSeconds = new Histogram({
            name: `${this.serviceName}_create_group_duration_seconds`,
            help: 'Time taken to create a group.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.listGroupsAttemptsTotal = new Counter({
            name: `${this.serviceName}_list_groups_attempts_total`,
            help: 'Total attempts to list groups for a user.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.listGroupsDurationSeconds = new Histogram({
            name: `${this.serviceName}_list_groups_duration_seconds`,
            help: 'Time taken to list user groups.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getMembershipAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_membership_attempts_total`,
            help: 'Total attempts to get a user\'s membership in a group.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getMembershipDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_membership_duration_seconds`,
            help: 'Time taken to get group membership.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.leaveGroupAttemptsTotal = new Counter({
            name: `${this.serviceName}_leave_group_attempts_total`,
            help: 'Total attempts for a user to leave a group.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.leaveGroupDurationSeconds = new Histogram({
            name: `${this.serviceName}_leave_group_duration_seconds`,
            help: 'Time taken to leave a group.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.removeMemberAttemptsTotal = new Counter({
            name: `${this.serviceName}_remove_member_attempts_total`,
            help: 'Total attempts to remove a member from a group.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.removeMemberDurationSeconds = new Histogram({
            name: `${this.serviceName}_remove_member_duration_seconds`,
            help: 'Time taken to remove a member.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.addMemberAttemptsTotal = new Counter({
            name: `${this.serviceName}_add_member_attempts_total`,
            help: 'Total attempts to add members to a group.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.addMemberDurationSeconds = new Histogram({
            name: `${this.serviceName}_add_member_duration_seconds`,
            help: 'Time taken to add a member.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getMembershipListAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_membership_list_attempts_total`,
            help: 'Total attempts to get a group\'s full membership list.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getMembershipListDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_membership_list_duration_seconds`,
            help: 'Time taken to get a group\'s full membership list.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.getGroupNameAttemptsTotal = new Counter({
            name: `${this.serviceName}_get_group_name_attempts_total`,
            help: 'Total attempts to get a group\'s name.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.getGroupNameDurationSeconds = new Histogram({
            name: `${this.serviceName}_get_group_name_duration_seconds`,
            help: 'Time taken to get a group\'s name.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

        this.validateUsersAttemptsTotal = new Counter({
            name: `${this.serviceName}_validate_users_attempts_total`,
            help: 'Total attempts to validate users via RPC call.',
            labelNames: ['status'],
            registers: [this.registry],
        });

        this.validateUsersDurationSeconds = new Histogram({
            name: `${this.serviceName}_validate_users_duration_seconds`,
            help: 'Time taken for the users RPC call.',
            labelNames: ['status'],
            buckets: defaultBuckets,
            registers: [this.registry],
        });

    }

    private _incAttempts(counter: Counter<string>, status: string) {
        counter.inc({ status });
    }

    recordCreateGroup(status: 'success' | 'failure') {
        this._incAttempts(this.createGroupAttemptsTotal, status);
    }

    recordListGroups(status: 'success' | 'failure') {
        this._incAttempts(this.listGroupsAttemptsTotal, status);
    }

    recordGetMembership(status: 'success' | 'failure') {
        this._incAttempts(this.getMembershipAttemptsTotal, status);
    }

    recordLeaveGroup(status: 'success' | 'failure') {
        this._incAttempts(this.leaveGroupAttemptsTotal, status);
    }

    recordRemoveMember(status: 'success' | 'failure') {
        this._incAttempts(this.removeMemberAttemptsTotal, status);
    }

    recordAddMember(status: 'success' | 'failure') {
        this._incAttempts(this.addMemberAttemptsTotal, status);
    }

    recordGetMembershipList(status: 'success' | 'failure') {
        this._incAttempts(this.getMembershipListAttemptsTotal, status);
    }

    recordGetGroupName(status: 'success' | 'failure') {
        this._incAttempts(this.getGroupNameAttemptsTotal, status);
    }

    recordValidateUsers(status: 'success' | 'failure') {
        this._incAttempts(this.validateUsersAttemptsTotal, status);
    }


}