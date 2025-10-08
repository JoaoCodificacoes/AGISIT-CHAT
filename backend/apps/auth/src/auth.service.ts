import {Injectable, UnauthorizedException, Inject, Logger} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { firstValueFrom } from 'rxjs';
import {CONFIG} from "@common/config";

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);
    constructor(
        @Inject('REDIS_SERVICE') private readonly redisService: ClientProxy,
        private readonly jwt: JwtService,
    ) {
        this.logger.log(`Redis URL from CONFIG: ${CONFIG.REDIS_URL}`);
    }



    async register(email: string, password: string) {
        return firstValueFrom(
            this.redisService.send({ cmd: 'users:create_user' }, { email, password })
        );
    }

    async login(email: string, password: string) {

        const user = await firstValueFrom(
            this.redisService.send({ cmd: 'users:find_user_by_email' }, { email })
        );

        if (!user) throw new UnauthorizedException('Invalid credentials');

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) throw new UnauthorizedException('Invalid credentials');

        const payload = { sub: user.id, email: user.email };
        const access_token = await this.jwt.signAsync(payload);
        return { access_token };
    }
}
