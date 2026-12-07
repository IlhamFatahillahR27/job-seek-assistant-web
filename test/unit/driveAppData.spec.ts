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
})
