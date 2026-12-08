import { describe, expect, it } from 'vitest'
import en from '../../i18n/locales/en.json'
import id from '../../i18n/locales/id.json'

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = []
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path))
    }
    else {
      keys.push(path)
    }
  }
  return keys.sort()
}

function collectValues(obj: Record<string, unknown>): Array<{ key: string; value: unknown }> {
  const out: Array<{ key: string; value: unknown }> = []
  const walk = (node: Record<string, unknown>, prefix = '') => {
    for (const [k, v] of Object.entries(node)) {
      const path = prefix ? `${prefix}.${k}` : k
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        walk(v as Record<string, unknown>, path)
      }
      else {
        out.push({ key: path, value: v })
      }
    }
  }
  walk(obj)
  return out
}

describe('i18n locale parity (id.json <-> en.json)', () => {
  it('has 100% matching translation keys between ID and EN locales', () => {
    const idKeys = collectKeys(id as Record<string, unknown>)
    const enKeys = collectKeys(en as Record<string, unknown>)

    expect(idKeys).toEqual(enKeys)
  })

  it('contains no empty string values in either locale', () => {
    for (const entry of collectValues(id as Record<string, unknown>)) {
      expect(typeof entry.value, `ID key ${entry.key}`).toBe('string')
      expect(String(entry.value).trim().length, `ID key ${entry.key} is empty`).toBeGreaterThan(0)
    }
    for (const entry of collectValues(en as Record<string, unknown>)) {
      expect(typeof entry.value, `EN key ${entry.key}`).toBe('string')
      expect(String(entry.value).trim().length, `EN key ${entry.key} is empty`).toBeGreaterThan(0)
    }
  })

  it('escapes literal @ characters using vue-i18n literal syntax', () => {
    const unescapedAtRegex = /(?<!\{')@(?!'\})/
    for (const [label, messages] of [['ID', id], ['EN', en]] as const) {
      for (const entry of collectValues(messages as Record<string, unknown>)) {
        expect(
          unescapedAtRegex.test(String(entry.value)),
          `${label} key ${entry.key} contains unescaped @ (use {'@'})`,
        ).toBe(false)
      }
    }
  })
})
