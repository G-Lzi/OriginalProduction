-- CreateTable
CREATE TABLE "clients" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "company_name" TEXT,
    "address_line1" TEXT,
    "address_line2" TEXT,
    "city" TEXT,
    "postal_code" TEXT,
    "country" TEXT DEFAULT 'France',
    "siret" TEXT,
    "tva_number" TEXT,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "articles" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "unit_price" REAL NOT NULL DEFAULT 0,
    "category" TEXT,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "default_tva_rate" REAL DEFAULT 20,
    "unit" TEXT DEFAULT 'unite',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Order" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "client_id" INTEGER,
    "client_name" TEXT NOT NULL,
    "client_email" TEXT,
    "client_phone" TEXT,
    "client_address" TEXT,
    "description" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" REAL NOT NULL DEFAULT 0,
    "total_amount" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "devis_status" TEXT DEFAULT 'brouillon',
    "devis_created_at" DATETIME,
    "devis_sent_at" DATETIME,
    "devis_validated_at" DATETIME,
    "bat_status" TEXT DEFAULT 'na',
    "bat_created_at" DATETIME,
    "bat_sent_at" DATETIME,
    "bat_validated_at" DATETIME,
    "bdc_status" TEXT DEFAULT 'na',
    "bdc_received_at" DATETIME,
    "bdc_reference" TEXT,
    "production_status" TEXT DEFAULT 'na',
    "production_started_at" DATETIME,
    "production_completed_at" DATETIME,
    "production_notes" TEXT,
    "bl_status" TEXT DEFAULT 'na',
    "bl_created_at" DATETIME,
    "bl_delivered_at" DATETIME,
    "bl_reference" TEXT,
    "facture_status" TEXT DEFAULT 'na',
    "facture_created_at" DATETIME,
    "facture_sent_at" DATETIME,
    "facture_paid_at" DATETIME,
    "facture_reference" TEXT,
    "facture_due_date" DATETIME,
    "validity_date" DATETIME,
    "validity_days" INTEGER DEFAULT 30,
    "cgv_text" TEXT,
    "payment_terms" TEXT,
    "global_discount_type" TEXT DEFAULT 'none',
    "global_discount_value" REAL DEFAULT 0,
    "total_ht" REAL DEFAULT 0,
    "total_tva" REAL DEFAULT 0,
    "total_ttc" REAL DEFAULT 0,
    "template_id" INTEGER,
    "duplicated_from_id" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "Order_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "devis_lines" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "order_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "article_id" INTEGER,
    "designation" TEXT NOT NULL,
    "description" TEXT,
    "quantity" REAL NOT NULL DEFAULT 1,
    "unit" TEXT NOT NULL DEFAULT 'unite',
    "unit_price" REAL NOT NULL DEFAULT 0,
    "discount_type" TEXT NOT NULL DEFAULT 'none',
    "discount_value" REAL NOT NULL DEFAULT 0,
    "tva_rate" REAL NOT NULL DEFAULT 20,
    "line_total_ht" REAL NOT NULL DEFAULT 0,
    "line_total_tva" REAL NOT NULL DEFAULT 0,
    "line_total_ttc" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "devis_lines_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "devis_lines_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "company_settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "value" TEXT,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "devis_templates" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "devis_template_lines" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "template_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "article_id" INTEGER,
    "designation" TEXT NOT NULL,
    "description" TEXT,
    "quantity" REAL NOT NULL DEFAULT 1,
    "unit" TEXT NOT NULL DEFAULT 'unite',
    "unit_price" REAL NOT NULL DEFAULT 0,
    "discount_type" TEXT NOT NULL DEFAULT 'none',
    "discount_value" REAL NOT NULL DEFAULT 0,
    "tva_rate" REAL NOT NULL DEFAULT 20,
    "notes" TEXT,
    CONSTRAINT "devis_template_lines_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "devis_templates" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "devis_template_lines_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "articles_reference_key" ON "articles"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "company_settings_key_key" ON "company_settings"("key");
