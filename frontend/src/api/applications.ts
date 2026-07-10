import type { Application, ApplicationCreate, ApplicationUpdate } from '../types'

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

export function listApplications(): Promise<Application[]> {
  return fetch(`${API_BASE_URL}/applications`).then((res) =>
    handleResponse<Application[]>(res),
  )
}

export function createApplication(data: ApplicationCreate): Promise<Application> {
  return fetch(`${API_BASE_URL}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then((res) => handleResponse<Application>(res))
}

export function updateApplication(
  id: number,
  data: ApplicationUpdate,
): Promise<Application> {
  return fetch(`${API_BASE_URL}/applications/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then((res) => handleResponse<Application>(res))
}

export function deleteApplication(id: number): Promise<void> {
  return fetch(`${API_BASE_URL}/applications/${id}`, {
    method: 'DELETE',
  }).then((res) => handleResponse<void>(res))
}
