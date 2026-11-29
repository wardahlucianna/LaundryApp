<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('processStages', function (Blueprint $table) {
            $table->uuid('processStageId')->primary();
            $table->string('code', 30)->unique();
            $table->string('name', 100)->unique();
            $table->text('description')->nullable();
            $table->boolean('isActive')->default(true);
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index('isActive');
        });

        Schema::create('serviceProcessStages', function (Blueprint $table) {
            $table->uuid('serviceProcessStageId')->primary();
            $table->foreignUuid('serviceId')->constrained('services', 'serviceId')->cascadeOnDelete();
            $table->foreignUuid('processStageId')->constrained('processStages', 'processStageId')->restrictOnDelete();
            $table->unsignedSmallInteger('sequence');
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->unique(['serviceId', 'processStageId']);
            $table->unique(['serviceId', 'sequence']);
            $table->index('processStageId');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('serviceProcessStages');
        Schema::dropIfExists('processStages');
    }
};
