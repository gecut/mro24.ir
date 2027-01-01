/** Waits before a tile that did not come is asked for again. After the last one the map goes on without the tile. */
const waitsMs = [500, 1_500, 4_000] as const;

/** A refusal of the key or the address stays one, however often it is asked. 408 and 429 only mean «later». */
const refusal = /failed: 4(?!08|29)\d\d/u;

export type TileWatchOptions<Tile> = {
  /** No tile came at all and none will. */
  onFail: (error: unknown) => void;
  /** The first tile is there: something of the map can be seen. */
  onFirst: () => void;
  retry: (tile: Tile) => void;
};

/**
 * Follows the tiles of one map. The map counts as open with its first tile, not with its last one, and a tile that the line
 * lost is asked for again, which the library does not do.
 */
export function watchTiles<Tile>({ onFail, onFirst, retry }: TileWatchOptions<Tile>) {
  const tries = new Map<string, number>();
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  let hasTile = false;

  return {
    failed(name: string, tile: Tile, error: unknown) {
      const tried = tries.get(name) ?? 0;
      const wait = refusal.test(String(error)) ? undefined : waitsMs[tried];

      if (wait === undefined) {
        // A tile that still waits for its next try may come.
        if (!hasTile && waiting.size === 0) onFail(error);

        return;
      }
      tries.set(name, tried + 1);
      clearTimeout(waiting.get(name));
      waiting.set(name, setTimeout(() => {
        waiting.delete(name);
        retry(tile);
      }, wait));
    },
    loaded(name: string) {
      tries.delete(name);
      if (hasTile) return;
      hasTile = true;
      onFirst();
    },
    stop() {
      for (const timer of waiting.values()) clearTimeout(timer);
      waiting.clear();
    },
  };
}
