<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE "incentivePeriodDetails" ALTER COLUMN "amount" TYPE BIGINT USING ROUND("amount")::BIGINT');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE "incentivePeriodDetails" ALTER COLUMN "amount" TYPE DECIMAL(14, 2) USING "amount"::DECIMAL(14, 2)');
    }
};
