import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();

    const start = Date.now();
    const requestId = (req as any).id ?? req.headers['x-request-id'];
    const method = req.method;
    const url = req.originalUrl ?? req.url;

    return next.handle().pipe(
      tap({
        next: () => {
          const ms = Date.now() - start;
          const statusCode = res.statusCode;
          // eslint-disable-next-line no-console
          console.log(
            JSON.stringify({
              level: 'info',
              msg: 'http_request',
              requestId,
              method,
              url,
              statusCode,
              ms,
            }),
          );
        },
      }),
    );
  }
}

