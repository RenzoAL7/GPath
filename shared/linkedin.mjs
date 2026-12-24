// Shared by the browser and the API, so both accept the same LinkedIn links.

export const linkedinSearchMessage =
  'Ese enlace es una búsqueda de LinkedIn. Abre una oferta individual o pega su descripción.'

export function isLinkedinHost(hostname) {
  return /(^|\.)linkedin\.com$/i.test(hostname.replace(/\.$/, ''))
}

/**
 * Turns the links people copy (from a search, the recommended list or an email)
 * into the public page of that offer. Returns null for a LinkedIn list without a
 * selected offer, and leaves every other link as it came.
 */
export function publicOfferUrl(value) {
  const url = new URL(value)
  if (!isLinkedinHost(url.hostname)) return url
  const path = url.pathname.replace(/^\/comm(?=\/)/i, '')
  if (!/^\/jobs(?:\/|$)/i.test(path)) return url
  // Email links carry personal tokens in the query, so it is dropped.
  if (/^\/jobs\/view\/[^/]/i.test(path)) return new URL(path, url.origin)
  const selected = url.searchParams.get('currentJobId')?.trim() ?? ''
  return /^\d+$/.test(selected) ? new URL(`/jobs/view/${selected}`, url.origin) : null
}
