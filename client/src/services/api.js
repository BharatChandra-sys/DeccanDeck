export class ApiError extends Error {
  constructor(status, { code, message, details, requestId } = {}) {
    super(message ?? 'Could not reach the server. Check your connection and try again.');
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        'X-Requested-With': 'DeccanDeck',
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) throw new ApiError(response.status, result?.error);
  return result.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
