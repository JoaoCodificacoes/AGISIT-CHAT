import { Injectable } from '@nestjs/common';
import { BaseMetricsService, MetricsConfig } from '@common/metrics/metrics.service';

const GATEWAY_METRICS_CONFIG: MetricsConfig = {
    serviceName: 'gateway_microservice',
    defaultLabels: { service: 'Gateway' },
};

@Injectable()
export class GatewayMetricsService extends BaseMetricsService {
    constructor() {
        super(GATEWAY_METRICS_CONFIG)
    }

}