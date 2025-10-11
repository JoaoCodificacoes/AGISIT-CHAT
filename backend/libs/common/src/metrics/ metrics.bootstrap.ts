import { INestApplication } from '@nestjs/common';
import { BaseMetricsService } from './metrics.service';
import { DEFAULTS } from "../config";

export async function bootstrapMetrics(
    appName: string,
    metricsService: BaseMetricsService
): Promise<INestApplication> {


    const express = require('express');
    const metricsApp = express();

    metricsApp.get('/metrics', async (_req: any, res: any) => {
        res.set('Content-Type', metricsService.getContentType());
        res.send(await metricsService.getMetrics());
    });

    metricsApp.listen(DEFAULTS.METRICS_PORT, '0.0.0.0',  () => {
        console.log(`[Metrics] ${appName} metrics endpoint available at http://localhost:${DEFAULTS.METRICS_PORT}/metrics`);
    });

    return metricsApp;
}