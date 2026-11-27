const BASE_URL = import.meta.env.VITE_API_URL || ''

export async function api(path, options = {}) {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) return null

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('Server javobi noto\'g\'ri')
  }

  if (!response.ok) {
    const details = payload.details ? ` (${Object.values(payload.details).join(', ')})` : ''
    throw new Error(`${payload.error || 'So\'rov bajarilmadi'}${details}`)
  }

  return payload.data
}
