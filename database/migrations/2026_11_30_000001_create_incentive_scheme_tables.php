<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incentiveSchemes', function (Blueprint $table) {
            $table->uuid('incentiveSchemeId')->primary();
            $table->string('name', 120)->unique();
            $table->boolean('isActive')->default(true);
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index('isActive');
        });

        Schema::create('incentiveSchemeDetails', function (Blueprint $table) {
            $table->uuid('incentiveSchemeDetailId')->primary();
            $table->foreignUuid('incentiveSchemeId')->constrained('incentiveSchemes', 'incentiveSchemeId')->cascadeOnDelete();
            $table->foreignUuid('serviceId')->constrained('services', 'serviceId')->restrictOnDelete();
            $table->foreignUuid('serviceTypeId')->constrained('serviceTypes', 'serviceTypeId')->restrictOnDelete();
            $table->foreignUuid('processStageId')->constrained('processStages', 'processStageId')->restrictOnDelete();
            $table->string('calculationUnit', 20);
            $table->decimal('amount', 14, 2);
            $table->date('startDate');
            $table->date('endDate')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index(['incentiveSchemeId', 'serviceId', 'processStageId', 'startDate'], 'incentive_rates_lookup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incentiveSchemeDetails');
        Schema::dropIfExists('incentiveSchemes');
    }
};
