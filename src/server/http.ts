const MAX_ERROR_DETAIL_LENGTH = 500

/**
 * Resolves the backend API base URL from the server environment.
 *
 * @throws {Error} When `BASE_URL` is missing or empty.
 */
export function getApiBaseUrl(): string {
  const baseUrl = process.env.BASE_URL

  if (!baseUrl) {
    throw new Error('BASE_URL is not configured')
  }

  return baseUrl
}

/** Builds a concise error from a failed upstream response. */
export async function buildHttpError(
  action: string,
  response: Response,
  detailLimit = MAX_ERROR_DETAIL_LENGTH,
): Promise<Error> {
  const rawBody = await response.text()
  const details = rawBody.slice(0, detailLimit)
  const suffix = details ? `: ${details}` : ''

  return new Error(
    `${action} (${response.status} ${response.statusText})${suffix}`,
  )
}
