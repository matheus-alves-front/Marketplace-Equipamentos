import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AppConfigService } from '../configs/app-config.service';
import { JwtStrategy } from './jwt.strategy';
import { PasswordService } from './password.service';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        secret: config.jwtSecret,
        signOptions: { expiresIn: config.jwtExpiresIn },
      }),
    }),
  ],
  providers: [JwtStrategy, PasswordService, RolesGuard],
  exports: [JwtModule, PasswordService, RolesGuard],
})
export class AuthCommonModule {}

