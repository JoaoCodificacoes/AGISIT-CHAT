import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PrismaModule } from './prisma/prisma.module';
import { UsersMetricsService } from './users.metrics.service';

@Module({
    imports: [PrismaModule],
    providers: [UsersService, UsersMetricsService],
    controllers: [UsersController],
    exports: [UsersService, UsersMetricsService],
})
export class UsersModule {}
