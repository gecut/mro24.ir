/** The street line of an address: the street and, where they are known, the plaque and the unit. */
export function streetLine(address: { addressLine: string; plaque?: string | null; unit?: string | null }): string {
  return [
    address.addressLine,
    address.plaque ? `پلاک ${address.plaque}` : null,
    address.unit ? `واحد ${address.unit}` : null,
  ].filter(Boolean).join("، ");
}
