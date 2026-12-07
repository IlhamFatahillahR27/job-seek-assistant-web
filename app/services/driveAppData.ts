import type { DriveFileMeta } from '../../shared/types/application'

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'

export class DriveApiError extends Error {
  readonly status: number
  readonly isAuthError: boolean
  readonly isRateLimit: boolean

  constructor(status: number, message: string) {
    super(message)
    this.name = 'DriveApiError'
    this.status = status
    this.isAuthError = status === 401 || status === 403
    this.isRateLimit = status === 429
  }
}

export interface DriveServiceOptions {
  maxRetries?: number
  baseDelayMs?: number
  fetchImpl?: typeof fetch
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status < 600)
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export class DriveAppDataService {
  private readonly maxRetries: number
  private readonly baseDelayMs: number
  private readonly fetchImpl: typeof fetch

  constructor(options: DriveServiceOptions = {}) {
    this.maxRetries = options.maxRetries ?? 3
    this.baseDelayMs = options.baseDelayMs ?? 300
    this.fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))
  }

  private async fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
    let lastError: unknown

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.fetchImpl(url, init)

        if (response.ok) {
          return response
        }

        if (response.status === 401 || response.status === 403) {
          const text = await response.text().catch(() => '')
          throw new DriveApiError(response.status, text || `Google Drive auth error (${response.status})`)
        }

        if (isRetryableStatus(response.status) && attempt < this.maxRetries) {
          const jitter = Math.floor(Math.random() * 100)
          const delay = Math.min(this.baseDelayMs * (2 ** attempt) + jitter, 5000)
          await sleep(delay)
          continue
        }

        const errText = await response.text().catch(() => '')
        throw new DriveApiError(response.status, errText || `Google Drive API error (${response.status})`)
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
    const params = new URLSearchParams({
      spaces: 'appDataFolder',
      q: "trashed = false and name contains 'jsa-'",
      fields: 'files(id,name,modifiedTime,size)',
      pageSize: '100',
    })

    const response = await this.fetchWithRetry(`${DRIVE_API_BASE}/files?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    const payload = await response.json() as { files?: DriveFileMeta[] }
    return payload.files ?? []
  }

  async findAppDataFile(accessToken: string, fileName: string): Promise<DriveFileMeta | null> {
    const escaped = fileName.replace(/'/g, "\\'")
    const params = new URLSearchParams({
      spaces: 'appDataFolder',
      q: `name = '${escaped}' and trashed = false`,
      fields: 'files(id,name,modifiedTime,size)',
      pageSize: '1',
    })

    const response = await this.fetchWithRetry(`${DRIVE_API_BASE}/files?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    const payload = await response.json() as { files?: DriveFileMeta[] }
    return payload.files?.[0] ?? null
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
    const boundary = `jsa_boundary_${Date.now()}`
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
}

export const driveAppDataService = new DriveAppDataService()
