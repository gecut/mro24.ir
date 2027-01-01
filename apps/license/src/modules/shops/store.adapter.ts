import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { Database } from "bun:sqlite";

import { type ShopState, shopStateSchema } from "./state.schema";

export type Shop = {
  createdAt: string;
  id: string;
  /** When the shop last asked; null: never. An old time means that the shop does not reach this service. */
  lastAskedAt: null | string;
  name: string;
  state: ShopState;
};

export type StateChange = { at: string; reason: string; state: ShopState };

type ShopRow = { created_at: string; id: string; last_asked_at: null | string; name: string; state: string };
type ChangeRow = { at: string; reason: string; state: string };

const schemaSql = `
  CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    state TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_asked_at TEXT
  ) STRICT;
  CREATE TABLE IF NOT EXISTS state_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id TEXT NOT NULL REFERENCES shops (id),
    state TEXT NOT NULL,
    reason TEXT NOT NULL,
    at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS state_changes_shop ON state_changes (shop_id, id);
  CREATE TRIGGER IF NOT EXISTS state_changes_keep BEFORE UPDATE ON state_changes
    BEGIN SELECT RAISE(ABORT, 'The history is never changed'); END;
  CREATE TRIGGER IF NOT EXISTS state_changes_stay BEFORE DELETE ON state_changes
    BEGIN SELECT RAISE(ABORT, 'The history is never changed'); END;
`;

const stateOf = (text: string) => shopStateSchema.parse(JSON.parse(text));

const shopOf = (row: ShopRow): Shop => ({
  createdAt: row.created_at,
  id: row.id,
  lastAskedAt: row.last_asked_at,
  name: row.name,
  state: stateOf(row.state),
});

/**
 * The shops and every change of their state, in one SQLite file. A shop has no data here besides its name: the service
 * knows nothing about the customers of a shop.
 */
export function openShopStore(path: string) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true, });
  const database = new Database(path, { create: true, strict: true, });

  database.run("PRAGMA journal_mode = WAL");
  database.run("PRAGMA foreign_keys = ON");
  database.run(schemaSql);

  const find = (id: string): null | Shop => {
    const row = database.query<ShopRow, [string]>("SELECT * FROM shops WHERE id = ?").get(id);

    return row && shopOf(row);
  };
  const addChange = (shopId: string, { at, reason, state, }: StateChange) => {
    database.query("INSERT INTO state_changes (shop_id, state, reason, at) VALUES (?, ?, ?, ?)")
      .run(shopId, JSON.stringify(state), reason, at);
  };

  return {
    close: () => database.close(),
    /** A new shop is active. Null: a shop has this name already. */
    create: database.transaction((name: string, reason: string, now: Date): null | Shop => {
      if (database.query("SELECT 1 FROM shops WHERE name = ?").get(name)) return null;
      // Unguessable: whoever knows the id can ask for the state.
      const id = crypto.randomUUID();
      const at = now.toISOString();
      const state: ShopState = { status: "active", };

      database.query("INSERT INTO shops (id, name, state, created_at) VALUES (?, ?, ?, ?)").run(id, name, JSON.stringify(state), at);
      addChange(id, { at, reason, state, });

      return find(id);
    }),
    find,
    /** The newest change first. */
    history: (id: string): StateChange[] => database
      .query<ChangeRow, [string]>("SELECT state, reason, at FROM state_changes WHERE shop_id = ? ORDER BY id DESC")
      .all(id)
      .map((row) => ({ at: row.at, reason: row.reason, state: stateOf(row.state), })),
    isReady: () => database.query("SELECT 1 FROM shops LIMIT 1").all().length >= 0,
    list: (): Shop[] => database.query<ShopRow, []>("SELECT * FROM shops ORDER BY name").all()
      .map(shopOf),
    /** Null: no shop has this id. The state and its history line are written together or not at all. */
    setState: database.transaction((id: string, state: ShopState, reason: string, now: Date): null | Shop => {
      const { changes, } = database.query("UPDATE shops SET state = ? WHERE id = ?").run(JSON.stringify(state), id);

      if (changes === 0) return null;
      addChange(id, { at: now.toISOString(), reason, state, });

      return find(id);
    }),
    touch: (id: string, now: Date): void => {
      database.query("UPDATE shops SET last_asked_at = ? WHERE id = ?").run(now.toISOString(), id);
    },
  };
}

export type ShopStore = ReturnType<typeof openShopStore>;
