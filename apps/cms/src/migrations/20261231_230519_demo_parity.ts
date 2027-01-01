import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_reviews_source" AS ENUM('order', 'site');
  CREATE TABLE "articles_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_articles_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "contact_info" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phone" varchar,
  	"mobile" varchar,
  	"email" varchar,
  	"hours" varchar,
  	"address" varchar,
  	"promo_title" varchar,
  	"promo_text" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "product_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "shipping_methods_provinces" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notifications" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_page_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_page_v_version_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "navigation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contact_channels_channels_placements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contact_channels_channels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contact_channels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "product_tags" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "shipping_methods_provinces" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "home_page_sections" CASCADE;
  DROP TABLE "_home_page_v_version_sections" CASCADE;
  DROP TABLE "navigation_items" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "contact_channels_channels_placements" CASCADE;
  DROP TABLE "contact_channels_channels" CASCADE;
  DROP TABLE "contact_channels" CASCADE;
  ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_product_id_products_id_fk";
  
  ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_order_item_id_order_items_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_product_tags_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_tags_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_pages_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_notifications_fk";
  
  ALTER TABLE "home_page" DROP CONSTRAINT IF EXISTS "home_page_banner_image_id_media_id_fk";
  
  ALTER TABLE "_home_page_v" DROP CONSTRAINT IF EXISTS "_home_page_v_version_banner_image_id_media_id_fk";
  
  DROP INDEX "reviews_product_idx";
  DROP INDEX "reviews_order_item_idx";
  DROP INDEX "customer_product_1_idx";
  DROP INDEX "inquiries_kind_idx";
  DROP INDEX "faqs_category_idx";
  DROP INDEX "payload_locked_documents_rels_product_tags_id_idx";
  DROP INDEX "payload_locked_documents_rels_tags_id_idx";
  DROP INDEX "payload_locked_documents_rels_pages_id_idx";
  DROP INDEX "payload_locked_documents_rels_notifications_id_idx";
  DROP INDEX "home_page_banner_image_idx";
  DROP INDEX "_home_page_v_version_version_banner_image_idx";
  ALTER TABLE "addresses" ALTER COLUMN "province" DROP NOT NULL;
  ALTER TABLE "addresses" ALTER COLUMN "postal_code" DROP NOT NULL;
  ALTER TABLE "addresses" ALTER COLUMN "plaque" DROP NOT NULL;
  ALTER TABLE "reviews" ALTER COLUMN "customer_id" DROP NOT NULL;
  ALTER TABLE "customers" ADD COLUMN "email" varchar;
  ALTER TABLE "products" ADD COLUMN "popularity_score" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "reviews" ADD COLUMN "show_on_home" boolean DEFAULT false;
  ALTER TABLE "reviews" ADD COLUMN "author_name" varchar;
  ALTER TABLE "reviews" ADD COLUMN "city" varchar;
  ALTER TABLE "reviews" ADD COLUMN "order_id" integer;
  ALTER TABLE "reviews" ADD COLUMN "source" "enum_reviews_source" DEFAULT 'site' NOT NULL;
  ALTER TABLE "articles" ADD COLUMN "featured" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_featured" boolean DEFAULT false;
  ALTER TABLE "home_page" ADD COLUMN "band_text" varchar;
  ALTER TABLE "_home_page_v" ADD COLUMN "version_band_text" varchar;
  ALTER TABLE "articles_texts" ADD CONSTRAINT "articles_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_texts" ADD CONSTRAINT "_articles_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_texts_order_parent" ON "articles_texts" USING btree ("order","parent_id");
  CREATE INDEX "_articles_v_texts_order_parent" ON "_articles_v_texts" USING btree ("order","parent_id");
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "products_popularity_score_idx" ON "products" USING btree ("popularity_score");
  CREATE INDEX "reviews_show_on_home_idx" ON "reviews" USING btree ("show_on_home");
  CREATE INDEX "reviews_order_idx" ON "reviews" USING btree ("order_id");
  CREATE INDEX "reviews_source_idx" ON "reviews" USING btree ("source");
  CREATE INDEX "articles_featured_idx" ON "articles" USING btree ("featured");
  CREATE INDEX "_articles_v_version_version_featured_idx" ON "_articles_v" USING btree ("version_featured");
  -- Written by hand: a review of the old model keeps its writer and its order.
  UPDATE "reviews" SET "author_name" = COALESCE(NULLIF(TRIM(CONCAT_WS(' ', c."first_name", c."last_name")), ''), 'مشتری') FROM "customers" c WHERE c."id" = "reviews"."customer_id";
  UPDATE "reviews" SET "author_name" = 'مشتری' WHERE "author_name" IS NULL;
  UPDATE "reviews" SET "order_id" = i."order_id", "source" = 'order' FROM "order_items" i WHERE i."id" = "reviews"."order_item_id";
  ALTER TABLE "reviews" ALTER COLUMN "author_name" SET NOT NULL;
  ALTER TABLE "products" DROP COLUMN "review_count";
  ALTER TABLE "products" DROP COLUMN "rating_sum";
  ALTER TABLE "addresses" DROP COLUMN "recipient_first_name";
  ALTER TABLE "addresses" DROP COLUMN "recipient_last_name";
  ALTER TABLE "addresses" DROP COLUMN "recipient_phone";
  ALTER TABLE "reviews" DROP COLUMN "title";
  ALTER TABLE "reviews" DROP COLUMN "product_id";
  ALTER TABLE "reviews" DROP COLUMN "order_item_id";
  ALTER TABLE "reviews" DROP COLUMN "verified_purchase";
  ALTER TABLE "inquiries" DROP COLUMN "subject";
  ALTER TABLE "inquiries" DROP COLUMN "email";
  ALTER TABLE "inquiries" DROP COLUMN "kind";
  ALTER TABLE "inquiries" DROP COLUMN "business_name";
  ALTER TABLE "inquiries" DROP COLUMN "city";
  ALTER TABLE "inquiries" DROP COLUMN "product_categories";
  ALTER TABLE "inquiries" DROP COLUMN "monthly_capacity";
  ALTER TABLE "inquiries" DROP COLUMN "website";
  ALTER TABLE "faqs" DROP COLUMN "category";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "product_tags_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tags_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pages_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notifications_id";
  ALTER TABLE "home_page" DROP COLUMN "hero_variant";
  ALTER TABLE "home_page" DROP COLUMN "banner_image_id";
  ALTER TABLE "_home_page_v" DROP COLUMN "version_hero_variant";
  ALTER TABLE "_home_page_v" DROP COLUMN "version_banner_image_id";
  ALTER TABLE "store_settings" DROP COLUMN "product_page_purchase_notes";
  ALTER TABLE "store_settings" DROP COLUMN "product_page_care_guide";
  ALTER TABLE "commerce_policy" DROP COLUMN "reviews_buyers_only";
  ALTER TABLE "commerce_policy" DROP COLUMN "reviews_approval_required";
  ALTER TABLE "commerce_policy" DROP COLUMN "reviews_store_reviews_enabled";
  ALTER TABLE "legal_pages" DROP COLUMN "returns_title";
  ALTER TABLE "legal_pages" DROP COLUMN "returns_updated_on";
  ALTER TABLE "legal_pages" DROP COLUMN "returns_content";
  ALTER TABLE "legal_pages" DROP COLUMN "returns_seo_title";
  ALTER TABLE "legal_pages" DROP COLUMN "returns_seo_description";
  DROP TYPE "public"."enum_inquiries_kind";
  DROP TYPE "public"."enum_tags_group";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_faqs_category";
  DROP TYPE "public"."enum_shipping_methods_provinces";
  DROP TYPE "public"."enum_notifications_type";
  DROP TYPE "public"."enum_notifications_route_key";
  DROP TYPE "public"."enum_home_page_sections_key";
  DROP TYPE "public"."enum_home_page_sections_variant";
  DROP TYPE "public"."enum_home_page_hero_variant";
  DROP TYPE "public"."enum__home_page_v_version_sections_key";
  DROP TYPE "public"."enum__home_page_v_version_sections_variant";
  DROP TYPE "public"."enum__home_page_v_version_hero_variant";
  DROP TYPE "public"."enum_contact_channels_channels_placements";
  DROP TYPE "public"."enum_contact_channels_channels_kind";`)
}

// The removed values are gone, so this works only while no address and no review is stored. Otherwise restore the backup.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_inquiries_kind" AS ENUM('contact', 'supplier');
  CREATE TYPE "public"."enum_tags_group" AS ENUM('season', 'material', 'style', 'customization', 'audience', 'promo', 'other');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_faqs_category" AS ENUM('general', 'shipping', 'orders', 'pricing');
  CREATE TYPE "public"."enum_shipping_methods_provinces" AS ENUM('tehran', 'alborz', 'isfahan', 'fars', 'khorasan-razavi', 'east-azerbaijan', 'west-azerbaijan', 'ardabil', 'gilan', 'mazandaran', 'golestan', 'qazvin', 'zanjan', 'qom', 'markazi', 'hamadan', 'kurdistan', 'kermanshah', 'ilam', 'lorestan', 'khuzestan', 'chaharmahal-bakhtiari', 'kohgiluyeh-boyer-ahmad', 'bushehr', 'hormozgan', 'kerman', 'yazd', 'semnan', 'south-khorasan', 'north-khorasan', 'sistan-baluchestan');
  CREATE TYPE "public"."enum_notifications_type" AS ENUM('order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-ready', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued', 'return-approved', 'return-rejected');
  CREATE TYPE "public"."enum_notifications_route_key" AS ENUM('order-detail');
  CREATE TYPE "public"."enum_home_page_sections_key" AS ENUM('categories', 'offers', 'products', 'about', 'bestSellers', 'brands', 'banner', 'articles', 'faq');
  CREATE TYPE "public"."enum_home_page_sections_variant" AS ENUM('story', 'marquee', 'tiles', 'grid', 'band', 'split', 'overlay', 'carousel', 'hub');
  CREATE TYPE "public"."enum_home_page_hero_variant" AS ENUM('full', 'compact');
  CREATE TYPE "public"."enum__home_page_v_version_sections_key" AS ENUM('categories', 'offers', 'products', 'about', 'bestSellers', 'brands', 'banner', 'articles', 'faq');
  CREATE TYPE "public"."enum__home_page_v_version_sections_variant" AS ENUM('story', 'marquee', 'tiles', 'grid', 'band', 'split', 'overlay', 'carousel', 'hub');
  CREATE TYPE "public"."enum__home_page_v_version_hero_variant" AS ENUM('full', 'compact');
  CREATE TYPE "public"."enum_contact_channels_channels_placements" AS ENUM('banner', 'fab', 'footer', 'contact-page');
  CREATE TYPE "public"."enum_contact_channels_channels_kind" AS ENUM('instagram', 'telegram', 'whatsapp', 'eitaa', 'bale', 'rubika', 'soroush', 'aparat', 'linkedin', 'youtube', 'x', 'phone', 'email');
  CREATE TABLE "product_tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"tag_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"group" "enum_tags_group" DEFAULT 'other' NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"content" jsonb,
  	"slug" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"published_at" timestamp(3) with time zone,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_slug" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_slug_lock" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "shipping_methods_provinces" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_shipping_methods_provinces",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_notifications_type" NOT NULL,
  	"read_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"customer_id" integer NOT NULL,
  	"order_id" integer,
  	"action_url" varchar,
  	"route_key" "enum_notifications_route_key",
  	"event_key" varchar NOT NULL,
  	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "home_page_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" "enum_home_page_sections_key",
  	"variant" "enum_home_page_sections_variant",
  	"visible" boolean DEFAULT true
  );
  
  CREATE TABLE "_home_page_v_version_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" "enum__home_page_v_version_sections_key",
  	"variant" "enum__home_page_v_version_sections_variant",
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "navigation_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"new_tab" boolean DEFAULT false,
  	"url" varchar NOT NULL,
  	"sort_order" numeric DEFAULT 0
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "contact_channels_channels_placements" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_contact_channels_channels_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "contact_channels_channels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_contact_channels_channels_kind" NOT NULL,
  	"handle" varchar NOT NULL
  );
  
  CREATE TABLE "contact_channels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"banner_text" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "articles_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_articles_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contact_info" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_texts" CASCADE;
  DROP TABLE "_articles_v_texts" CASCADE;
  DROP TABLE "contact_info" CASCADE;
  ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_order_id_orders_id_fk";
  
  DROP INDEX "products_popularity_score_idx";
  DROP INDEX "reviews_show_on_home_idx";
  DROP INDEX "reviews_order_idx";
  DROP INDEX "reviews_source_idx";
  DROP INDEX "articles_featured_idx";
  DROP INDEX "_articles_v_version_version_featured_idx";
  ALTER TABLE "addresses" ALTER COLUMN "province" SET NOT NULL;
  ALTER TABLE "addresses" ALTER COLUMN "postal_code" SET NOT NULL;
  ALTER TABLE "addresses" ALTER COLUMN "plaque" SET NOT NULL;
  ALTER TABLE "reviews" ALTER COLUMN "customer_id" SET NOT NULL;
  ALTER TABLE "products" ADD COLUMN "review_count" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "products" ADD COLUMN "rating_sum" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "addresses" ADD COLUMN "recipient_first_name" varchar NOT NULL;
  ALTER TABLE "addresses" ADD COLUMN "recipient_last_name" varchar NOT NULL;
  ALTER TABLE "addresses" ADD COLUMN "recipient_phone" varchar NOT NULL;
  ALTER TABLE "reviews" ADD COLUMN "title" varchar;
  ALTER TABLE "reviews" ADD COLUMN "product_id" integer NOT NULL;
  ALTER TABLE "reviews" ADD COLUMN "order_item_id" integer;
  ALTER TABLE "reviews" ADD COLUMN "verified_purchase" boolean DEFAULT true;
  ALTER TABLE "inquiries" ADD COLUMN "subject" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "email" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "kind" "enum_inquiries_kind" NOT NULL;
  ALTER TABLE "inquiries" ADD COLUMN "business_name" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "city" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "product_categories" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "monthly_capacity" varchar;
  ALTER TABLE "inquiries" ADD COLUMN "website" varchar;
  ALTER TABLE "faqs" ADD COLUMN "category" "enum_faqs_category" DEFAULT 'general' NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_tags_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tags_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notifications_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "hero_variant" "enum_home_page_hero_variant" DEFAULT 'full';
  ALTER TABLE "home_page" ADD COLUMN "banner_image_id" integer;
  ALTER TABLE "_home_page_v" ADD COLUMN "version_hero_variant" "enum__home_page_v_version_hero_variant" DEFAULT 'full';
  ALTER TABLE "_home_page_v" ADD COLUMN "version_banner_image_id" integer;
  ALTER TABLE "store_settings" ADD COLUMN "product_page_purchase_notes" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "product_page_care_guide" varchar;
  ALTER TABLE "commerce_policy" ADD COLUMN "reviews_buyers_only" boolean DEFAULT true;
  ALTER TABLE "commerce_policy" ADD COLUMN "reviews_approval_required" boolean DEFAULT true;
  ALTER TABLE "commerce_policy" ADD COLUMN "reviews_store_reviews_enabled" boolean DEFAULT false;
  ALTER TABLE "legal_pages" ADD COLUMN "returns_title" varchar NOT NULL;
  ALTER TABLE "legal_pages" ADD COLUMN "returns_updated_on" timestamp(3) with time zone;
  ALTER TABLE "legal_pages" ADD COLUMN "returns_content" jsonb;
  ALTER TABLE "legal_pages" ADD COLUMN "returns_seo_title" varchar;
  ALTER TABLE "legal_pages" ADD COLUMN "returns_seo_description" varchar;
  ALTER TABLE "product_tags" ADD CONSTRAINT "product_tags_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_tags" ADD CONSTRAINT "product_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "shipping_methods_provinces" ADD CONSTRAINT "shipping_methods_provinces_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_sections" ADD CONSTRAINT "home_page_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_sections" ADD CONSTRAINT "_home_page_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_channels_channels_placements" ADD CONSTRAINT "contact_channels_channels_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_channels_channels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_channels_channels" ADD CONSTRAINT "contact_channels_channels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contact_channels"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "product_tags_product_idx" ON "product_tags" USING btree ("product_id");
  CREATE INDEX "product_tags_tag_idx" ON "product_tags" USING btree ("tag_id");
  CREATE INDEX "product_tags_updated_at_idx" ON "product_tags" USING btree ("updated_at");
  CREATE INDEX "product_tags_created_at_idx" ON "product_tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "product_tag_idx" ON "product_tags" USING btree ("product_id","tag_id");
  CREATE INDEX "tags_group_idx" ON "tags" USING btree ("group");
  CREATE UNIQUE INDEX "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "shipping_methods_provinces_order_idx" ON "shipping_methods_provinces" USING btree ("order");
  CREATE INDEX "shipping_methods_provinces_parent_idx" ON "shipping_methods_provinces" USING btree ("parent_id");
  CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");
  CREATE INDEX "notifications_read_at_idx" ON "notifications" USING btree ("read_at");
  CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  CREATE INDEX "notifications_customer_idx" ON "notifications" USING btree ("customer_id");
  CREATE INDEX "notifications_order_idx" ON "notifications" USING btree ("order_id");
  CREATE UNIQUE INDEX "notifications_event_key_idx" ON "notifications" USING btree ("event_key");
  CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
  CREATE INDEX "home_page_sections_order_idx" ON "home_page_sections" USING btree ("_order");
  CREATE INDEX "home_page_sections_parent_id_idx" ON "home_page_sections" USING btree ("_parent_id");
  CREATE INDEX "_home_page_v_version_sections_order_idx" ON "_home_page_v_version_sections" USING btree ("_order");
  CREATE INDEX "_home_page_v_version_sections_parent_id_idx" ON "_home_page_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "navigation_items_order_idx" ON "navigation_items" USING btree ("_order");
  CREATE INDEX "navigation_items_parent_id_idx" ON "navigation_items" USING btree ("_parent_id");
  CREATE INDEX "contact_channels_channels_placements_order_idx" ON "contact_channels_channels_placements" USING btree ("order");
  CREATE INDEX "contact_channels_channels_placements_parent_idx" ON "contact_channels_channels_placements" USING btree ("parent_id");
  CREATE INDEX "contact_channels_channels_order_idx" ON "contact_channels_channels" USING btree ("_order");
  CREATE INDEX "contact_channels_channels_parent_id_idx" ON "contact_channels_channels" USING btree ("_parent_id");
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_tags_fk" FOREIGN KEY ("product_tags_id") REFERENCES "public"."product_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk" FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_banner_image_id_media_id_fk" FOREIGN KEY ("banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_page_v" ADD CONSTRAINT "_home_page_v_version_banner_image_id_media_id_fk" FOREIGN KEY ("version_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id");
  CREATE INDEX "reviews_order_item_idx" ON "reviews" USING btree ("order_item_id");
  CREATE UNIQUE INDEX "customer_product_1_idx" ON "reviews" USING btree ("customer_id","product_id");
  CREATE INDEX "inquiries_kind_idx" ON "inquiries" USING btree ("kind");
  CREATE INDEX "faqs_category_idx" ON "faqs" USING btree ("category");
  CREATE INDEX "payload_locked_documents_rels_product_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("product_tags_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("notifications_id");
  CREATE INDEX "home_page_banner_image_idx" ON "home_page" USING btree ("banner_image_id");
  CREATE INDEX "_home_page_v_version_version_banner_image_idx" ON "_home_page_v" USING btree ("version_banner_image_id");
  ALTER TABLE "customers" DROP COLUMN "email";
  ALTER TABLE "products" DROP COLUMN "popularity_score";
  ALTER TABLE "reviews" DROP COLUMN "show_on_home";
  ALTER TABLE "reviews" DROP COLUMN "author_name";
  ALTER TABLE "reviews" DROP COLUMN "city";
  ALTER TABLE "reviews" DROP COLUMN "order_id";
  ALTER TABLE "reviews" DROP COLUMN "source";
  ALTER TABLE "articles" DROP COLUMN "featured";
  ALTER TABLE "_articles_v" DROP COLUMN "version_featured";
  ALTER TABLE "home_page" DROP COLUMN "band_text";
  ALTER TABLE "_home_page_v" DROP COLUMN "version_band_text";
  DROP TYPE "public"."enum_reviews_source";`)
}
