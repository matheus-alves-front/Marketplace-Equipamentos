import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfigService } from './common/configs/app-config.service';
import { HttpExceptionFilter } from './common/http/http-exception.filter';
import { HttpLoggingInterceptor } from './common/observability/http-logging.interceptor';
import { RequestIdMiddleware } from './common/observability/request-id.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(AppConfigService);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (config.webOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`), false);
    },
    credentials: true,
  });

  app.use(RequestIdMiddleware());
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new HttpLoggingInterceptor());

  await app.listen(config.port);
}
bootstrap();
