CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "backup_snapshots" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"device_id" uuid NOT NULL,
	"snapshot_version" integer NOT NULL,
	"snapshot_at" timestamp with time zone NOT NULL,
	"object_key" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"content_hash" text NOT NULL,
	"encryption_metadata" jsonb NOT NULL,
	"schema_version" integer NOT NULL,
	"app_version" text NOT NULL,
	"status" text DEFAULT 'available' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "backup_snapshots_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "backup_snapshots_snapshot_version_check" CHECK ("backup_snapshots"."snapshot_version" >= 1),
	CONSTRAINT "backup_snapshots_size_bytes_check" CHECK ("backup_snapshots"."size_bytes" >= 0),
	CONSTRAINT "backup_snapshots_object_key_check" CHECK (length("backup_snapshots"."object_key") > 0),
	CONSTRAINT "backup_snapshots_content_hash_check" CHECK (length("backup_snapshots"."content_hash") > 0),
	CONSTRAINT "backup_snapshots_encryption_metadata_check" CHECK (jsonb_typeof("backup_snapshots"."encryption_metadata") = 'object'),
	CONSTRAINT "backup_snapshots_schema_version_check" CHECK ("backup_snapshots"."schema_version" >= 1),
	CONSTRAINT "backup_snapshots_app_version_check" CHECK (length("backup_snapshots"."app_version") > 0),
	CONSTRAINT "backup_snapshots_status_check" CHECK ("backup_snapshots"."status" in ('available', 'failed', 'deleted'))
);
--> statement-breakpoint
CREATE TABLE "usage_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"request_id" uuid NOT NULL,
	"task" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"input_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"cost_micros" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usage_events_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "usage_events_task_check" CHECK (length("usage_events"."task") > 0),
	CONSTRAINT "usage_events_provider_check" CHECK (length("usage_events"."provider") > 0),
	CONSTRAINT "usage_events_model_check" CHECK (length("usage_events"."model") > 0),
	CONSTRAINT "usage_events_input_tokens_check" CHECK ("usage_events"."input_tokens" >= 0),
	CONSTRAINT "usage_events_output_tokens_check" CHECK ("usage_events"."output_tokens" >= 0),
	CONSTRAINT "usage_events_cost_micros_check" CHECK ("usage_events"."cost_micros" >= 0)
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "backup_snapshots" ADD CONSTRAINT "backup_snapshots_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "account_provider_id_account_id_uidx" ON "account" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "backup_snapshots_user_id_snapshot_at_idx" ON "backup_snapshots" USING btree ("user_id","snapshot_at");--> statement-breakpoint
CREATE INDEX "backup_snapshots_user_id_device_id_idx" ON "backup_snapshots" USING btree ("user_id","device_id");--> statement-breakpoint
CREATE INDEX "usage_events_user_id_created_at_idx" ON "usage_events" USING btree ("user_id","created_at");