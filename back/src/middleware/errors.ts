import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export const handleApiError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};

    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? 'form');
      fields[field] ??= issue.message;
    }

    response.status(400).json({ message: 'Проверьте заполнение полей.', fields });
    return;
  }

  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({ message: 'Некорректный JSON.' });
    return;
  }

  if (error?.type === 'entity.too.large') {
    response.status(413).json({ message: 'Слишком большой запрос.' });
    return;
  }

  console.error(error);
  response.status(500).json({ message: 'Ошибка сервера. Попробуйте позже.' });
};
