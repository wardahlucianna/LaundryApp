<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('services', function (Blueprint $table) {
            $table->uuid('serviceId')->primary();
            $table->foreignUuid('serviceTypeId')->constrained('serviceTypes', 'serviceTypeId')->restrictOnDelete();
            $table->foreignUuid('unitId')->constrained('units', 'unitId')->restrictOnDelete();
            $table->string('name', 120);
            $table->unsignedInteger('duration');
            $table->string('durationUnit', 10)->default('Hari');
            $table->boolean('isActive')->default(true);
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index(['serviceTypeId', 'isActive']);
            $table->index('name');
        });

        Schema::create('serviceOutletPrices', function (Blueprint $table) {
            $table->uuid('serviceOutletPriceId')->primary();
            $table->foreignUuid('serviceId')->constrained('services', 'serviceId')->cascadeOnDelete();
            $table->foreignUuid('outletId')->constrained('outlets', 'outletId')->restrictOnDelete();
            $table->decimal('price', 14, 2);
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->unique(['serviceId', 'outletId']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('serviceOutletPrices');
        Schema::dropIfExists('services');
    }
};
