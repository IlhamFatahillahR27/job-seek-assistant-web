import { describe, expect, it, vi } from 'vitest'
import { DriveApiError, DriveAppDataService } from '../../app/services/driveAppData'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('DriveAppDataService', () => {
  it('lists appDataFolder files with Bearer token and spaces=appDataFolder', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        files: [
          { id: 'f1', name: 'jsa-summary-index.v1.json', modifiedTime: '2026-11-14T00:00:00Z' },
        ],
      }),
    )

    const service = new DriveAppDataService({ fetchImpl: fetchMock, baseDelayMs: 1 })
    const files = await service.listAppDataFiles('test-token')

    expect(files).toHaveLength(1)
    expect(files[0]?.id).toBe('f1')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain('spaces=appDataFolder')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token')
  })

  it('creates JSON file in appDataFolder using multipart upload', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        id: 'new-file-id',
        name: 'jsa-applications-2026.v1.json',
        modifiedTime: '2026-11-14T10:00:00Z',
      }),
    )

    const service = new DriveAppDataService({ fetchImpl: fetchMock, baseDelayMs: 1 })
    const created = await service.createJsonFile('tok', 'jsa-applications-2026.v1.json', {
      schemaVersion: 1,
      year: 2026,
      updatedAt: '2026-11-14T10:00:00Z',
      records: [],
    })

    expect(created.id).toBe('new-file-id')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain('uploadType=multipart')
    expect(init?.method).toBe('POST')
    expect(String(init?.body)).toContain('"parents":["appDataFolder"]')
  })

  it('retries on 429 and 503 before succeeding', async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(new Response('service unavailable', { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ schemaVersion: 1, totalApplications: 5 }))

    const service = new DriveAppDataService({
      fetchImpl: fetchMock,
      maxRetries: 3,
      baseDelayMs: 1,
    })

    const data = await service.downloadJsonFile<{ totalApplications: number }>('tok', 'f1')
    expect(data.totalApplications).toBe(5)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('throws DriveApiError immediately on 401 without retrying', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response('unauthorized', { status: 401 }),
    )

    const service = new DriveAppDataService({
      fetchImpl: fetchMock,
      maxRetries: 3,
      baseDelayMs: 1,
    })

    await expect(service.listAppDataFiles('expired-token')).rejects.toMatchObject({
      name: 'DriveApiError',
      status: 401,
      isAuthError: true,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('updates existing JSON file via PATCH media upload', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        id: 'f-year',
        name: 'jsa-applications-2026.v1.json',
        modifiedTime: '2026-11-15T00:00:00Z',
      }),
    )

    const service = new DriveAppDataService({ fetchImpl: fetchMock, baseDelayMs: 1 })
    const meta = await service.updateJsonFile('tok', 'f-year', { hello: 'world' })

    expect(meta.modifiedTime).toBe('2026-11-15T00:00:00Z')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain('/files/f-year?uploadType=media')
    expect(init?.method).toBe('PATCH')
  })

  it('throws DriveApiError after exhausting retries on persistent 500', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('server error', { status: 500 }),
    )

    const service = new DriveAppDataService({
      fetchImpl: fetchMock,
      maxRetries: 2,
      baseDelayMs: 1,
    })

    await expect(service.listAppDataFiles('tok')).rejects.toBeInstanceOf(DriveApiError)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('follows nextPageToken pagination when listing appDataFolder files', async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({
        files: [{ id: 'f1', name: 'jsa-applications-2025.v1.json', modifiedTime: '2025-12-01T00:00:00Z' }],
        nextPageToken: 'page-2-token',
      }))
      .mockResolvedValueOnce(jsonResponse({
        files: [{ id: 'f2', name: 'jsa-applications-2026.v1.json', modifiedTime: '2026-12-01T00:00:00Z' }],
      }))

    const service = new DriveAppDataService({ fetchImpl: fetchMock, baseDelayMs: 1 })
    const files = await service.listAppDataFiles('tok')

    expect(files.map(f => f.id)).toEqual(['f1', 'f2'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1]![0])).toContain('pageToken=page-2-token')
  })

  it('distinguishes 403 rateLimitExceeded (retryable) vs storageQuotaExceeded vs insufficientPermissions', async () => {
    const rateLimitBody = JSON.stringify({
      error: { errors: [{ reason: 'userRateLimitExceeded', message: 'Rate limit' }] },
    })
    const quotaBody = JSON.stringify({
      error: { errors: [{ reason: 'storageQuotaExceeded', message: 'Quota full' }] },
    })
    const permBody = JSON.stringify({
      error: { errors: [{ reason: 'insufficientPermissions', message: 'No permission' }] },
    })

    // 1. Rate limit 403 retries and succeeds
    const retryMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(rateLimitBody, { status: 403 }))
      .mockResolvedValueOnce(jsonResponse({ files: [] }))
    const retrySvc = new DriveAppDataService({ fetchImpl: retryMock, maxRetries: 2, baseDelayMs: 1 })
    await expect(retrySvc.listAppDataFiles('tok')).resolves.toEqual([])
    expect(retryMock).toHaveBeenCalledTimes(2)

    // 2. Storage quota 403 fails immediately with isQuotaExceeded=true, isAuthError=false
    const quotaMock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(quotaBody, { status: 403 }))
    const quotaSvc = new DriveAppDataService({ fetchImpl: quotaMock, maxRetries: 2, baseDelayMs: 1 })
    await expect(quotaSvc.listAppDataFiles('tok')).rejects.toMatchObject({
      status: 403,
      reason: 'storageQuotaExceeded',
      isQuotaExceeded: true,
      isAuthError: false,
    })
    expect(quotaMock).toHaveBeenCalledTimes(1)

    // 3. Insufficient permissions 403 fails immediately with isAuthError=true
    const permMock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(permBody, { status: 403 }))
    const permSvc = new DriveAppDataService({ fetchImpl: permMock, maxRetries: 2, baseDelayMs: 1 })
    await expect(permSvc.listAppDataFiles('tok')).rejects.toMatchObject({
      status: 403,
      reason: 'insufficientPermissions',
      isAuthError: true,
      isQuotaExceeded: false,
    })
    expect(permMock).toHaveBeenCalledTimes(1)
  })

  it('aborts hanging requests when timeoutMs expires', async () => {
    const fetchMock = vi.fn<typeof fetch>((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(init.signal?.reason ?? new Error('aborted'))
      })
    }))

    const service = new DriveAppDataService({
      fetchImpl: fetchMock,
      maxRetries: 0,
      baseDelayMs: 1,
      timeoutMs: 30,
    })

    await expect(service.listAppDataFiles('tok')).rejects.toThrow(/timed out/i)
  })
})
