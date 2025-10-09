import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, Registry,collectDefaultMetrics } from 'prom-client';
export interface MetricsConfig {
    serviceName: string;
    defaultLabels?: Record<string, string>;
}

@Injectable()
export class BaseMetricsService {
    protected readonly serviceName: string;
    public readonly registry: Registry;

    public readonly httpRequestsTotal: Counter<string>;
    public readonly httpRequestDuration: Histogram<string>;
    public readonly httpRequestErrors: Counter<string>;
    public readonly serviceUptime: Gauge<string>;
    public readonly serviceInfo: Gauge<string>;

    constructor(config: MetricsConfig) {
        this.serviceName = config.serviceName;
        this.registry = new Registry();

        collectDefaultMetrics({ register: this.registry });



        if (config.defaultLabels) {
            this.registry.setDefaultLabels(config.defaultLabels);
        }


        this.httpRequestsTotal = new Counter({
            name: `${this.serviceName}_http_requests_total`,
            help: 'Total number of HTTP requests',
            labelNames: ['method', 'route', 'status_code'],
            registers: [this.registry],
        });


        this.httpRequestDuration = new Histogram({
            name: `${this.serviceName}_http_request_duration_seconds`,
            help: 'HTTP request duration in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
            registers: [this.registry],
        });


        this.httpRequestErrors = new Counter({
            name: `${this.serviceName}_http_request_errors_total`,
            help: 'Total number of HTTP request errors',
            labelNames: ['method', 'route', 'error_type'],
            registers: [this.registry],
        });


        this.serviceUptime = new Gauge({
            name: `${this.serviceName}_uptime_seconds`,
            help: 'Service uptime in seconds',
            registers: [this.registry],
        });


        this.serviceInfo = new Gauge({
            name: `${this.serviceName}_info`,
            help: 'Service information',
            labelNames: ['version', 'environment'],
            registers: [this.registry],
        });


        const startTime = Date.now();
        setInterval(() => {
            this.serviceUptime.set((Date.now() - startTime) / 1000);
        }, 1000);


        this.serviceInfo.set(
            {
                version: process.env.APP_VERSION || '1.0.0',
                environment: process.env.NODE_ENV || 'development',
            },
            1
        );
    }


    async getMetrics(): Promise<string> {
        return this.registry.metrics();
    }

    getContentType(): string {
        return this.registry.contentType;
    }


    startTimer(metric: Histogram<string>, labels?: Record<string, string>) {
        return metric.startTimer(labels);
    }


    recordError(method: string, route: string, errorType: string) {
        this.httpRequestErrors.inc({ method, route, error_type: errorType });
    }
}
