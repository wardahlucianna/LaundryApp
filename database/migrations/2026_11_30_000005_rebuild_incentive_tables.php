<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('incentiveSchemeDetails');
        Schema::dropIfExists('incentiveSchemes');

        Schema::create('incentiveSchemes', function (Blueprint $table) {
            $table->uuid('incentiveSchemeId')->primary();
            $table->foreignUuid('serviceId')->unique()->constrained('services', 'serviceId')->restrictOnDelete();
            $table->uuid('createBy')->nullable();
            $table->uuid('updateBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
        });

        Schema::create('incentivePeriods', function (Blueprint $table) {
            $table->uuid('incentivePeriodId')->primary();
            $table->foreignUuid('incentiveSchemeId')->constrained('incentiveSchemes', 'incentiveSchemeId')->cascadeOnDelete();
            $table->date('startDate');
            $table->date('endDate')->nullable();
            $table->uuid('createBy')->nullable();
            $table->uuid('updateBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index(['incentiveSchemeId', 'startDate'], 'incentive_period_lookup_idx');
        });

        Schema::create('incentivePeriodDetails', function (Blueprint $table) {
            $table->uuid('incentivePeriodDetailId')->primary();
            $table->foreignUuid('incentivePeriodId')->constrained('incentivePeriods', 'incentivePeriodId')->cascadeOnDelete();
            $table->foreignUuid('processStageId')->constrained('processStages', 'processStageId')->restrictOnDelete();
            $table->decimal('amount', 14, 2);
            $table->uuid('createBy')->nullable();
            $table->uuid('updateBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->unique(['incentivePeriodId', 'processStageId'], 'incentive_period_stage_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incentivePeriodDetails');
        Schema::dropIfExists('incentivePeriods');
        Schema::dropIfExists('incentiveSchemes');
    }
};