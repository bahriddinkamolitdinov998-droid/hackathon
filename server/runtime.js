let fallback = process.env.NODE_ENV === 'test'

export function isFallback() {
  return fallback
}

export function setFallback(value) {
  fallback = value
}
