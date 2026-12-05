-- CreateTable
CREATE TABLE "record_views" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "organization_id" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "record_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "record_views_author_id_started_at_idx" ON "record_views"("author_id", "started_at");

-- CreateIndex
CREATE INDEX "record_views_organization_id_started_at_idx" ON "record_views"("organization_id", "started_at");
