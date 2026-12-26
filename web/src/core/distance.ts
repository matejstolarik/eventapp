/** Returns distance in km between two coordinates using the Haversine formula. */
export function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}

/** Formats distance for display: "340 m" or "1,2 km". */
export function formatDistance(km: number, lang: 'sk' | 'cs' | 'en'): string {
  const sep = lang === 'en' ? '.' : ','
  if (km < 1) {
    return `${Math.round(km * 1000)} m`
  }
  return `${km.toFixed(1).replace('.', sep)} km`
}

/** Bounding box of the administrative boundary of Prague: OSM relation 435514,
 * read from Nominatim on 2026-12-26 (task 116). */
export const PRAGUE_BOX = { south: 49.9419006, north: 50.1774302, west: 14.2244355, east: 14.7067867 }

export function isInPrague(loc: { lat: number; lng: number }): boolean {
  return loc.lat >= PRAGUE_BOX.south && loc.lat <= PRAGUE_BOX.north &&
    loc.lng >= PRAGUE_BOX.west && loc.lng <= PRAGUE_BOX.east
}
