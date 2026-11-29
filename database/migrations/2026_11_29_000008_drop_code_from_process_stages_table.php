<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('processStages', function (Blueprint $table) {
            // PostgreSQL automatically removes indexes and constraints dependent on this column.
            $table->dropColumn('code');
        });
    }

    public function down(): void
    {
        Schema::table('processStages', function (Blueprint $table) {
            $table->string('code', 30)->nullable()->unique();
        });
    }
};
