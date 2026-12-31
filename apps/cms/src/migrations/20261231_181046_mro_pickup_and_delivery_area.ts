import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_notifications_type" ADD VALUE 'order-ready' BEFORE 'order-delivered';
  CREATE TABLE "shipping_methods_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_first_name" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_last_name" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_phone" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_postal_code" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_province" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_city" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_address_line" DROP NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_plaque" DROP NOT NULL;
  ALTER TABLE "sms_settings" ADD COLUMN "events_order_ready_enabled" boolean DEFAULT false;
  ALTER TABLE "shipping_methods_texts" ADD CONSTRAINT "shipping_methods_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shipping_methods_texts_order_parent" ON "shipping_methods_texts" USING btree ("order","parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shipping_methods_texts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "shipping_methods_texts" CASCADE;
  ALTER TABLE "notifications" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_type";
  CREATE TYPE "public"."enum_notifications_type" AS ENUM('order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued', 'return-approved', 'return-rejected');
  ALTER TABLE "notifications" ALTER COLUMN "type" SET DATA TYPE "public"."enum_notifications_type" USING "type"::"public"."enum_notifications_type";
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_first_name" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_last_name" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_recipient_phone" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_postal_code" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_province" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_city" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_address_line" SET NOT NULL;
  ALTER TABLE "orders" ALTER COLUMN "shipping_address_snapshot_plaque" SET NOT NULL;
  ALTER TABLE "sms_settings" DROP COLUMN "events_order_ready_enabled";`)
}
