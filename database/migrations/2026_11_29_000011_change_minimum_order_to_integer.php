<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Support\\Facades\\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" DROP DEFAULT');
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" TYPE INTEGER USING ROUND("minimumOrder")::INTEGER');
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" SET DEFAULT 1');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" DROP DEFAULT');
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" TYPE DECIMAL(10, 2) USING "minimumOrder"::DECIMAL(10, 2)');
        DB::statement('ALTER TABLE "services" ALTER COLUMN "minimumOrder" SET DEFAULT 1.00');
    }
};
