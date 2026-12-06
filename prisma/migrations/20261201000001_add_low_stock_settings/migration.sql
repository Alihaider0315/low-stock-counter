-- CreateTable
CREATE TABLE "LowStockSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "threshold" INTEGER NOT NULL DEFAULT 5,
    "lowMessage" TEXT NOT NULL DEFAULT 'Only {count} left in stock — order soon',
    "inStockMessage" TEXT NOT NULL DEFAULT 'In stock',
    "outOfStockMessage" TEXT NOT NULL DEFAULT 'Currently out of stock',
    "showProgressBar" BOOLEAN NOT NULL DEFAULT true,
    "showInStock" BOOLEAN NOT NULL DEFAULT false,
    "accentColor" TEXT NOT NULL DEFAULT '#008060',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "LowStockSettings_shop_key" ON "LowStockSettings"("shop");
