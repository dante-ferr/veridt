-- DropTable
DROP TABLE "balance_cache";

-- AlterTable
ALTER TABLE "credit_orders"
ADD COLUMN     "buyer_id" TEXT,
ADD COLUMN     "buyer_name" TEXT,
ADD COLUMN     "owner_id" TEXT,
ADD COLUMN     "owner_type" TEXT;

UPDATE "credit_orders"
SET "owner_type" = 'account', "owner_id" = "account_id", "buyer_id" = "account_id";

ALTER TABLE "credit_orders"
ALTER COLUMN "buyer_id" SET NOT NULL,
ALTER COLUMN "owner_id" SET NOT NULL,
ALTER COLUMN "owner_type" SET NOT NULL;

-- DropIndex
DROP INDEX "credit_orders_account_id_created_at_idx";

ALTER TABLE "credit_orders" DROP COLUMN "account_id";

-- CreateIndex
CREATE INDEX "credit_orders_owner_type_owner_id_created_at_idx" ON "credit_orders"("owner_type", "owner_id", "created_at");

-- CreateTable
CREATE TABLE "wallet_balances" (
    "owner_type" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "available" INTEGER NOT NULL,

    CONSTRAINT "wallet_balances_pkey" PRIMARY KEY ("owner_type","owner_id"),
    CONSTRAINT "wallet_balances_owner_type_check" CHECK ("owner_type" IN ('account', 'organization')),
    CONSTRAINT "wallet_balances_available_check" CHECK ("available" >= 0)
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "owner_type" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "order_id" TEXT,
    "record_id" TEXT,
    "actor_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ledger_entries_owner_type_check" CHECK ("owner_type" IN ('account', 'organization')),
    CONSTRAINT "ledger_entries_kind_check" CHECK ("kind" IN ('purchase', 'reservation', 'refund'))
);

-- CreateIndex
CREATE INDEX "ledger_entries_owner_type_owner_id_created_at_idx" ON "ledger_entries"("owner_type", "owner_id", "created_at");

-- At most one reservation entry and one refund entry per record.
CREATE UNIQUE INDEX "ledger_entries_record_id_kind_key" ON "ledger_entries"("record_id", "kind") WHERE "record_id" IS NOT NULL;

-- CreateTable
CREATE TABLE "credit_reservations" (
    "record_id" TEXT NOT NULL,
    "owner_type" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "settled_at" TIMESTAMP(3),

    CONSTRAINT "credit_reservations_pkey" PRIMARY KEY ("record_id"),
    CONSTRAINT "credit_reservations_owner_type_check" CHECK ("owner_type" IN ('account', 'organization')),
    CONSTRAINT "credit_reservations_status_check" CHECK ("status" IN ('reserved', 'consumed', 'refunded')),
    CONSTRAINT "credit_reservations_amount_check" CHECK ("amount" > 0)
);

-- CreateTable
CREATE TABLE "outbox" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outbox_pkey" PRIMARY KEY ("id")
);
