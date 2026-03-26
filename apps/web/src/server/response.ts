import { NextResponse } from 'next/server'
import { HttpError } from './http'

export function jsonOk(data: unknown, init?: number) {
  return NextResponse.json(data, { status: init ?? 200 })
}

export function jsonError(err: unknown) {
  const status = err instanceof HttpError ? err.statusCode : 500
  const payload: { error: string; details?: unknown } = {
    error: err instanceof Error ? err.message : 'Server error',
  }
  if (err instanceof HttpError && err.details) payload.details = err.details
  return NextResponse.json(payload, { status })
}

