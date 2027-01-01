/**
 * The page that shows one point with a pin, for staff who send a courier. Google documents this address for every
 * device ("Maps URLs"); Neshan documents none.
 */
export function mapLink({ lat, lng }: { lat: number; lng: number }): string {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${lat},${lng}` })}`;
}
