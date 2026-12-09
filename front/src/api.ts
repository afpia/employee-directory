export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<ResponseData>(
  path: string,
  options: RequestInit = {},
): Promise<ResponseData> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: 'same-origin',
      headers,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(
      0,
      'Не удалось связаться с сервером. Проверьте подключение и повторите попытку.',
    );
  }

  if (response.status === 204) {
    return undefined as ResponseData;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ?? 'Не удалось выполнить запрос.',
      data?.fields,
    );
  }

  if (data === null) {
    throw new ApiError(0, 'Сервер вернул некорректный ответ. Попробуйте ещё раз.');
  }

  return data as ResponseData;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Произошла ошибка. Попробуйте ещё раз.';
}
