type ApiErrorBody = {
  error?: string
}

function parseJsonResponse<T>(body: string) {
  if (!body) return undefined

  try {
    return JSON.parse(body) as T & ApiErrorBody
  } catch {
    return undefined
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
    this.name = "ApiError"
  }
}

export async function requestJson<T>(
  url: string,
  init: RequestInit,
  fallbackMessage: string
) {
  const headers = new Headers(init.headers)
  headers.set("Accept", "application/json")
  if (!(init.body instanceof FormData))
    headers.set("Content-Type", "application/json")

  const response = await fetch(url, {
    ...init,
    headers,
  })
  const result = parseJsonResponse<T>(await response.text())

  if (!response.ok) {
    throw new ApiError(result?.error || fallbackMessage, response.status)
  }

  if (!result) {
    throw new ApiError(
      `${fallbackMessage} The server returned an invalid response.`,
      response.status
    )
  }

  return result
}
