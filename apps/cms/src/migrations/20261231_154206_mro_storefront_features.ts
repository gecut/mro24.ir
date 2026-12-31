import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "product_variants_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "home_page_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"alt" varchar,
  	"link" varchar
  );
  
  CREATE TABLE "_home_page_v_version_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"alt" varchar,
  	"link" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "home_page_sections" ALTER COLUMN "key" SET DATA TYPE text;
  DROP TYPE "public"."enum_home_page_sections_key";
  CREATE TYPE "public"."enum_home_page_sections_key" AS ENUM('categories', 'offers', 'products', 'about', 'bestSellers', 'brands', 'banner', 'articles', 'faq');
  ALTER TABLE "home_page_sections" ALTER COLUMN "key" SET DATA TYPE "public"."enum_home_page_sections_key" USING "key"::"public"."enum_home_page_sections_key";
  ALTER TABLE "_home_page_v_version_sections" ALTER COLUMN "key" SET DATA TYPE text;
  DROP TYPE "public"."enum__home_page_v_version_sections_key";
  CREATE TYPE "public"."enum__home_page_v_version_sections_key" AS ENUM('categories', 'offers', 'products', 'about', 'bestSellers', 'brands', 'banner', 'articles', 'faq');
  ALTER TABLE "_home_page_v_version_sections" ALTER COLUMN "key" SET DATA TYPE "public"."enum__home_page_v_version_sections_key" USING "key"::"public"."enum__home_page_v_version_sections_key";
  ALTER TABLE "store_settings" ALTER COLUMN "order_number_prefix" SET DEFAULT 'MRO';
  ALTER TABLE "products" ADD COLUMN "source_name" varchar;
  ALTER TABLE "products" ADD COLUMN "source_group" varchar;
  ALTER TABLE "products" ADD COLUMN "source_unit" varchar;
  ALTER TABLE "products" ADD COLUMN "source_imported_at" timestamp(3) with time zone;
  ALTER TABLE "addresses" ADD COLUMN "lat" numeric;
  ALTER TABLE "addresses" ADD COLUMN "lng" numeric;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_snapshot_lat" numeric;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_snapshot_lng" numeric;
  ALTER TABLE "orders" ADD COLUMN "customer_note" varchar;
  ALTER TABLE "product_variants_texts" ADD CONSTRAINT "product_variants_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_slides" ADD CONSTRAINT "home_page_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_slides" ADD CONSTRAINT "home_page_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_slides" ADD CONSTRAINT "_home_page_v_version_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_slides" ADD CONSTRAINT "_home_page_v_version_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "product_variants_texts_order_parent" ON "product_variants_texts" USING btree ("order","parent_id");
  CREATE INDEX "home_page_slides_order_idx" ON "home_page_slides" USING btree ("_order");
  CREATE INDEX "home_page_slides_parent_id_idx" ON "home_page_slides" USING btree ("_parent_id");
  CREATE INDEX "home_page_slides_image_idx" ON "home_page_slides" USING btree ("image_id");
  CREATE INDEX "_home_page_v_version_slides_order_idx" ON "_home_page_v_version_slides" USING btree ("_order");
  CREATE INDEX "_home_page_v_version_slides_parent_id_idx" ON "_home_page_v_version_slides" USING btree ("_parent_id");
  CREATE INDEX "_home_page_v_version_slides_image_idx" ON "_home_page_v_version_slides" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "product_variants_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_page_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_page_v_version_slides" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "product_variants_texts" CASCADE;
  DROP TABLE "home_page_slides" CASCADE;
  DROP TABLE "_home_page_v_version_slides" CASCADE;
  ALTER TABLE "home_page_sections" ALTER COLUMN "key" SET DATA TYPE text;
  DROP TYPE "public"."enum_home_page_sections_key";
  CREATE TYPE "public"."enum_home_page_sections_key" AS ENUM('about', 'brands', 'categories', 'products', 'banner', 'articles', 'faq');
  ALTER TABLE "home_page_sections" ALTER COLUMN "key" SET DATA TYPE "public"."enum_home_page_sections_key" USING "key"::"public"."enum_home_page_sections_key";
  ALTER TABLE "_home_page_v_version_sections" ALTER COLUMN "key" SET DATA TYPE text;
  DROP TYPE "public"."enum__home_page_v_version_sections_key";
  CREATE TYPE "public"."enum__home_page_v_version_sections_key" AS ENUM('about', 'brands', 'categories', 'products', 'banner', 'articles', 'faq');
  ALTER TABLE "_home_page_v_version_sections" ALTER COLUMN "key" SET DATA TYPE "public"."enum__home_page_v_version_sections_key" USING "key"::"public"."enum__home_page_v_version_sections_key";
  ALTER TABLE "store_settings" ALTER COLUMN "order_number_prefix" SET DEFAULT 'NX';
  ALTER TABLE "products" DROP COLUMN "source_name";
  ALTER TABLE "products" DROP COLUMN "source_group";
  ALTER TABLE "products" DROP COLUMN "source_unit";
  ALTER TABLE "products" DROP COLUMN "source_imported_at";
  ALTER TABLE "addresses" DROP COLUMN "lat";
  ALTER TABLE "addresses" DROP COLUMN "lng";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_snapshot_lat";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_snapshot_lng";
  ALTER TABLE "orders" DROP COLUMN "customer_note";`)
}
