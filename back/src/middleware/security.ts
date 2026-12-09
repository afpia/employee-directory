import type { RequestHandler } from 'express';

export const preventApiCaching: RequestHandler = (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
};

export function validateApiRequest(appOrigin?: string): RequestHandler {
  return (request, response, next) => {
    const isReadOnlyRequest = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);

    if (isReadOnlyRequest) {
      next();
      return;
    }

    const origin = request.get('origin');
    const allowedOrigin = appOrigin ?? `${request.protocol}://${request.get('host')}`;
    const hasForeignOrigin = origin && origin !== allowedOrigin;
    const isCrossSiteRequest = request.get('sec-fetch-site') === 'cross-site';

    if (hasForeignOrigin || isCrossSiteRequest) {
      response.status(403).json({ message: 'Запрос с этого сайта не разрешён.' });
      return;
    }

    if (!request.is('application/json')) {
      response.status(415).json({ message: 'Ожидается тело запроса в формате JSON.' });
      return;
    }

    next();
  };
}
