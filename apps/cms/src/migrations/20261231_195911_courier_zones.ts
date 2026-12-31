import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // The shop sends only by in-city courier and shop pickup now; drop any sample carrier rows so the narrowed
  // provider enum below casts without an invalid-value error on a database that still holds them.
  await db.execute(sql`DELETE FROM "shipping_methods" WHERE "provider" IN ('post', 'tipax', 'freight', 'other');`)
  await db.execute(sql`
   CREATE TABLE "shipping_methods_courier_zones_rings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"radius_km" numeric,
  	"fee_amount" numeric
  );
  
  ALTER TABLE "shipping_methods" ALTER COLUMN "provider" SET DATA TYPE text;
  ALTER TABLE "shipping_methods" ALTER COLUMN "provider" SET DEFAULT 'courier'::text;
  DROP TYPE "public"."enum_shipping_methods_provider";
  CREATE TYPE "public"."enum_shipping_methods_provider" AS ENUM('courier', 'pickup');
  ALTER TABLE "shipping_methods" ALTER COLUMN "provider" SET DEFAULT 'courier'::"public"."enum_shipping_methods_provider";
  ALTER TABLE "shipping_methods" ALTER COLUMN "provider" SET DATA TYPE "public"."enum_shipping_methods_provider" USING "provider"::"public"."enum_shipping_methods_provider";
  ALTER TABLE "shipping_methods" ADD COLUMN "courier_zones_origin_lat" numeric;
  ALTER TABLE "shipping_methods" ADD COLUMN "courier_zones_origin_lng" numeric;
  ALTER TABLE "shipping_methods_courier_zones_rings" ADD CONSTRAINT "shipping_methods_courier_zones_rings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shipping_methods_courier_zones_rings_order_idx" ON "shipping_methods_courier_zones_rings" USING btree ("_order");
  CREATE INDEX "shipping_methods_courier_zones_rings_parent_id_idx" ON "shipping_methods_courier_zones_rings" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_shipping_methods_provider" ADD VALUE 'post' BEFORE 'courier';
  ALTER TYPE "public"."enum_shipping_methods_provider" ADD VALUE 'tipax' BEFORE 'courier';
  ALTER TYPE "public"."enum_shipping_methods_provider" ADD VALUE 'freight' BEFORE 'pickup';
  ALTER TYPE "public"."enum_shipping_methods_provider" ADD VALUE 'other';
  ALTER TABLE "shipping_methods_courier_zones_rings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "shipping_methods_courier_zones_rings" CASCADE;
  ALTER TABLE "shipping_methods" ALTER COLUMN "provider" SET DEFAULT 'other';
  ALTER TABLE "shipping_methods" DROP COLUMN "courier_zones_origin_lat";
  ALTER TABLE "shipping_methods" DROP COLUMN "courier_zones_origin_lng";`)
}
