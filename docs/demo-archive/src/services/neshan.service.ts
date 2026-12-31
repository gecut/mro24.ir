import { reverseGeocodeDemo } from "@/lib/demo/geocode";
import { simulateNetwork } from "@/lib/demo/network";

export interface NeshanReverseResult {
  formattedAddress: string;
  city: string;
  rawCity: string;
  neighbourhood: string;
  state: string;
  routeName: string;
  lat: number;
  lng: number;
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<NeshanReverseResult> {
  await simulateNetwork({ signal });
  return reverseGeocodeDemo(lat, lng);
}
