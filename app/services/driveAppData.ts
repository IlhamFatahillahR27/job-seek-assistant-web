import type { DriveFileMeta } from '../../shared/types/application'

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'
const DEFAULT_TIMEOUT_MS = 15000
const MAX_PAGINATION_PAGES = 50

const RATE_LIMIT_REASONS = new Set([
  'userRateLimitExceeded',
  'rateLimitExceeded',
  'sharingRateLimitExceeded',
])

const QUOTA_EXCEEDED_REASONS = new Set([
  'storageQuotaExceeded',
  'quotaExceeded',
])

export interface DriveApiErrorDetails {
  reason?: string
  isAuthError?: boolean
  isRateLimit?: boolean
  isQuotaExceeded?: boolean
}

export class DriveApiError extends Error {
  readonly status: number
  readonly reason?: string
  readonly isAuthError: boolean
  readonly isRateLimit: boolean
  readonly isQuotaExceeded: boolean

  constructor(status: number, message: string, details: DriveApiErrorDetails = {}) {
    super(message)
    this.name = 'DriveApiError'
    this.status = status
    this.reason = details.reason
    this.isRateLimit = details.isRateLimit ?? (status === 429)
    this.isQuotaExceeded = details.isQuotaExceeded ?? false
    this.isAuthError = details.isAuthError ?? (
      status === 401
      || (status === 403 && !this.isRateLimit && !this.isQuotaExceeded)
    )
  }
}

export interface DriveServiceOptions {
  maxRetries?: number
  baseDelayMs?: number
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status < 600)
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function parseGoogleErrorPayload(rawText: string): { reason?: string; message?: string } {
  if (!rawText) return {}
  try {
    const parsed = JSON.parse(rawText) as {
      error?: {
        message?: string
        errors?: Array<{ reason?: string; message?: string }>
      }
    }
    const reason = parsed?.error?.errors?.[0]?.reason
    const message = parsed?.error?.message || parsed?.error?.errors?.[0]?.message
    return { reason, message }
  }
  catch {
    return {}
  }
}

export class DriveAppDataService {
  private readonly maxRetries: number
  private readonly baseDelayMs: number
  private readonly timeoutMs: number
  private readonly fetchImpl: typeof fetch

  constructor(options: DriveServiceOptions = {}) {
    this.maxRetries = options.maxRetries ?? 3
    this.baseDelayMs = options.baseDelayMs ?? 300
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    this.fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    if (typeof AbortController === 'undefined' || this.timeoutMs <= 0) {
      return await this.fetchImpl(url, init)
    }

    const controller = new AbortController()
    const timer = setTimeout(() => {
      controller.abort(new Error(`Google Drive request timed out after ${this.timeoutMs}ms`))
    }, this.timeoutMs)

    try {
      return await this.fetchImpl(url, {
        ...init,
        signal: controller.signal,
      })
    }
    finally {
      clearTimeout(timer)
    }
  }

  private async fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
    let lastError: unknown

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, init)

        if (response.ok) {
          return response
        }

        if (response.status === 401) {
          const text = await response.text().catch(() => '')
          const parsed = parseGoogleErrorPayload(text)
          throw new DriveApiError(401, parsed.message || text || 'Google Drive auth error (401)', {
            reason: parsed.reason,
            isAuthError: true,
          })
        }

        if (response.status === 403) {
          const text = await response.text().catch(() => '')
          const parsed = parseGoogleErrorPayload(text)
          const reason = parsed.reason

          if (reason && RATE_LIMIT_REASONS.has(reason)) {
            if (attempt < this.maxRetries) {
              const jitter = Math.floor(Math.random() * 100)
              const delay = Math.min(this.baseDelayMs * (2 ** attempt) + jitter, 5000)
              await sleep(delay)
              continue
            }
            throw new DriveApiError(403, parsed.message || text || 'Google Drive rate limit exceeded', {
              reason,
              isAuthError: false,
              isRateLimit: true,
            })
          }

          if (reason && QUOTA_EXCEEDED_REASONS.has(reason)) {
            throw new DriveApiError(403, parsed.message || text || 'Google Drive storage quota exceeded', {
              reason,
              isAuthError: false,
              isQuotaExceeded: true,
            })
          }

          throw new DriveApiError(403, parsed.message || text || 'Google Drive permission error (403)', {
            reason,
            isAuthError: true,
          })
        }

        if (isRetryableStatus(response.status) && attempt < this.maxRetries) {
          const jitter = Math.floor(Math.random() * 100)
          const delay = Math.min(this.baseDelayMs * (2 ** attempt) + jitter, 5000)
          await sleep(delay)
          continue
        }

        const errText = await response.text().catch(() => '')
        const parsed = parseGoogleErrorPayload(errText)
        throw new DriveApiError(response.status, parsed.message || errText || `Google Drive API error (${response.status})`, {
          reason: parsed.reason,
        })
      }
      catch (err) {
        if (err instanceof DriveApiError) {
          throw err
        }
        lastError = err
        if (attempt < this.maxRetries) {
          const jitter = Math.floor(Math.random() * 100)
          const delay = Math.min(this.baseDelayMs * (2 ** attempt) + jitter, 5000)
          await sleep(delay)
          continue
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Network error communicating with Google Drive')
  }

  async listAppDataFiles(accessToken: string): Promise<DriveFileMeta[]> {
    const collected: DriveFileMeta[] = []
    let nextPageToken: string | undefined

    for (let page = 0; page < MAX_PAGINATION_PAGES; page++) {
      const params = new URLSearchParams({
        spaces: 'appDataFolder',
        q: "trashed = false and name contains 'jsa-'",
        fields: 'nextPageToken,files(id,name,modifiedTime,size)',
        pageSize: '100',
      })
      if (nextPageToken) {
        params.set('pageToken', nextPageToken)
      }

      const response = await this.fetchWithRetry(`${DRIVE_API_BASE}/files?${params.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      const payload = await response.json() as { files?: DriveFileMeta[]; nextPageToken?: string }
      if (payload.files?.length) {
        collected.push(...payload.files)
      }

      if (!payload.nextPageToken) {
        break
      }
      nextPageToken = payload.nextPageToken
    }

    return collected
  }

  /**
   * Finds all non-trashed files in `appDataFolder` matching `fileName`, sorted newest first.
   * Supports safe deduplication if multiple devices created identically named files simultaneously.
   */
  async findAppDataFiles(accessToken: string, fileName: string): Promise<DriveFileMeta[]> {
    const escaped = fileName.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
    const collected: DriveFileMeta[] = []
    let nextPageToken: string | undefined

    for (let page = 0; page < MAX_PAGINATION_PAGES; page++) {
      const params = new URLSearchParams({
        spaces: 'appDataFolder',
        q: `name = '${escaped}' and trashed = false`,
        fields: 'nextPageToken,files(id,name,modifiedTime,size)',
        pageSize: '100',
      })
      if (nextPageToken) {
        params.set('pageToken', nextPageToken)
      }

      const response = await this.fetchWithRetry(`${DRIVE_API_BASE}/files?${params.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      const payload = await response.json() as { files?: DriveFileMeta[]; nextPageToken?: string }
      if (payload.files?.length) {
        collected.push(...payload.files)
      }

      if (!payload.nextPageToken) {
        break
      }
      nextPageToken = payload.nextPageToken
    }

    return collected.sort((a, b) => Date.parse(b.modifiedTime) - Date.parse(a.modifiedTime))
  }

  async findAppDataFile(accessToken: string, fileName: string): Promise<DriveFileMeta | null> {
    const matches = await this.findAppDataFiles(accessToken, fileName)
    return matches[0] ?? null
  }

  async downloadJsonFile<T>(accessToken: string, fileId: string): Promise<T> {
    const response = await this.fetchWithRetry(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    return await response.json() as T
  }

  async createJsonFile<T>(accessToken: string, fileName: string, data: T): Promise<DriveFileMeta> {
    const boundary = `jsa_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const metadata = JSON.stringify({
      name: fileName,
      parents: ['appDataFolder'],
      mimeType: 'application/json',
    })
    const content = JSON.stringify(data)

    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      metadata,
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      content,
      `--${boundary}--`,
      '',
    ].join('\r\n')

    const response = await this.fetchWithRetry(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,modifiedTime,size`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      },
    )

    return await response.json() as DriveFileMeta
  }

  async updateJsonFile<T>(accessToken: string, fileId: string, data: T): Promise<DriveFileMeta> {
    const response = await this.fetchWithRetry(
      `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,modifiedTime,size`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(data),
      },
    )

    return await response.json() as DriveFileMeta
  }

  async deleteFile(accessToken: string, fileId: string): Promise<void> {
    await this.fetchWithRetry(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
  }
}

export const driveAppDataService = new DriveAppDataService()
