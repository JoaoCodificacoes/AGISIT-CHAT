import { Global, Module } from '@nestjs/common';
import { BaseMetricsService } from './metrics.service';

@Global()
@Module({
    providers: [BaseMetricsService],
    exports: [BaseMetricsService],
})
export class MetricsModule {}
