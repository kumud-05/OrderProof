export function formatValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (Array.isArray(value)) {
    return value.map((item) => formatValue(item)).join(', ')
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${formatValue(item)}`)
      .join('; ')
  }
  return '—'
}

export function flattenSpecifications(specifications, prefix = '') {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) return []

  return Object.entries(specifications).flatMap(([key, value]) => {
    const name = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value).length ? flattenSpecifications(value, name) : [{ name, value }]
    }
    return [{ name, value }]
  })
}
