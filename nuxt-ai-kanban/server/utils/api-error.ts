export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message)
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (error && typeof error === 'object' && 'code' in error) {
    const dbError = error as { code?: string }
    if (dbError.code === '23505') {
      return new ApiError(409, 'Email is already registered')
    }
  }

  console.error('[api] Unexpected server error', error)
  return new ApiError(500, 'Internal server error')
}
