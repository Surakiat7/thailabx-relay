import 'server-only'

/**
 * Refuses writes started by another site. Forms here send `Origin: null` because of
 * our no-referrer policy, so the browser-controlled Sec-Fetch-Site header counts too.
 */
export const isSameOrigin = (request: Request, appOrigin: string) =>
  request.headers.get('sec-fetch-site') === 'same-origin' ||
  request.headers.get('origin') === appOrigin
