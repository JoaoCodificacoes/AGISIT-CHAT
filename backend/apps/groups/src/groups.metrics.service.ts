import { Injectable } from '@nestjs/common';
import { BaseMetricsService, MetricsConfig } from '@common/metrics/metrics.service';
import { Counter, Histogram } from 'prom-client';

const GROUPS_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'groups_microservice',
    defaultLabels: { service: 'Groups' },
};

@Injectable()
export class GroupsMetricsService extends BaseMetricsService {

    constructor() {
        super(GROUPS_METRICS_CONFIG);
    }
}
