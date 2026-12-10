import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveWebSocketUrl } from './notificationSocket'

describe('resolveWebSocketUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('uses the configured websocket URL when provided', () => {
    vi.stubEnv('VITE_WS_URL', 'wss://smartflow.example.com/ws/')

    expect(resolveWebSocketUrl()).toBe('wss://smartflow.example.com/ws')
  })

  it('derives the websocket URL from the default API URL', () => {
    vi.stubEnv('VITE_WS_URL', '')
    vi.stubEnv('VITE_API_URL', '')

    expect(resolveWebSocketUrl()).toBe('ws://localhost:8080/ws')
  })

  it('derives the websocket URL from a custom API URL', () => {
    vi.stubEnv('VITE_WS_URL', '')
    vi.stubEnv('VITE_API_URL', 'https://smartflow.example.com/api/')

    expect(resolveWebSocketUrl()).toBe('wss://smartflow.example.com/ws')
  })
})
