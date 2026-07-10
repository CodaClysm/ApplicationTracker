import type { Event, EventCreate, EventUpdate } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.detail ?? `Request failed with status ${response.status}`)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}

export function listEvents(applicationId: number): Promise<Event[]> {
  return fetch(`${API_BASE_URL}/applications/${applicationId}/events`).then((res) =>
    handleResponse<Event[]>(res),
  )
}

export function createEvent(
  applicationId: number,
  data: EventCreate,
): Promise<Event> {
  return fetch(`${API_BASE_URL}/applications/${applicationId}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then((res) => handleResponse<Event>(res))
}

export function updateEvent(
  applicationId: number,
  eventId: number,
  data: EventUpdate,
): Promise<Event> {
  return fetch(`${API_BASE_URL}/applications/${applicationId}/events/${eventId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then((res) => handleResponse<Event>(res))
}

export function deleteEvent(applicationId: number, eventId: number): Promise<void> {
  return fetch(`${API_BASE_URL}/applications/${applicationId}/events/${eventId}`, {
    method: 'DELETE',
  }).then((res) => handleResponse<void>(res))
}
