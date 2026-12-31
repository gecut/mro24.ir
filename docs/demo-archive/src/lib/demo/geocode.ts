import type { NeshanReverseResult } from '@/services/neshan.service'

// Neshan's reverse-geocoding key is a server secret, so the static demo answers
// with the closest of these well-known Tehran neighbourhoods instead.
const AREAS = [
  { name: 'سعادت‌آباد', street: 'بلوار دریا', lat: 35.7797, lng: 51.3737 },
  { name: 'ونک', street: 'خیابان ملاصدرا', lat: 35.7573, lng: 51.4098 },
  { name: 'تجریش', street: 'خیابان ولیعصر', lat: 35.8043, lng: 51.4256 },
  { name: 'پونک', street: 'بلوار میرزابابایی', lat: 35.7625, lng: 51.3305 },
  { name: 'یوسف‌آباد', street: 'خیابان اسدآبادی', lat: 35.7362, lng: 51.4055 },
  { name: 'انقلاب', street: 'خیابان کارگر شمالی', lat: 35.7012, lng: 51.3912 },
  { name: 'تهران‌پارس', street: 'خیابان جشنواره', lat: 35.7345, lng: 51.5364 },
  { name: 'نارمک', street: 'خیابان سمنگان', lat: 35.7336, lng: 51.4989 },
]

export function reverseGeocodeDemo(
  lat: number,
  lng: number,
): NeshanReverseResult {
  const distance = (area: (typeof AREAS)[number]) =>
    (area.lat - lat) ** 2 + (area.lng - lng) ** 2
  const area = AREAS.reduce((best, item) =>
    distance(item) < distance(best) ? item : best,
  )
  return {
    formattedAddress: `تهران، ${area.name}، ${area.street}`,
    city: `تهران، ${area.name}`,
    rawCity: 'تهران',
    neighbourhood: area.name,
    state: 'تهران',
    routeName: area.street,
    lat,
    lng,
  }
}
