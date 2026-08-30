import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

interface ExceptionResponseBody {
  message?: string | string[];
}

interface PgErrorLike {
  code?: string;
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as ExceptionResponseBody;
        message = body.message ?? message;
      }

      if (isStringArray(message)) {
        message = message[0] ?? 'Validation failed';
      }
    } else if (exception instanceof Error) {
      const pgError = exception as PgErrorLike;
      if (pgError.code === '23505') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Resource already exists';
      } else {
        console.error('Unhandled error:', exception);
      }
    }

    const finalMessage = isStringArray(message)
      ? (message[0] ?? 'Validation failed')
      : message;

    response.status(statusCode).json({ error: finalMessage });
  }
}
