<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->uuid('customerId')->primary();
            $table->string('customerCode', 30)->unique();
            $table->string('name', 150);
            $table->string('phone', 30)->nullable()->index();
            $table->string('email', 150)->nullable();
            $table->text('address')->nullable();
            $table->integer('pointBalance')->default(0);
            $table->boolean('isActive')->default(true);
            $table->uuid('createBy')->nullable();
            $table->uuid('updateBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->index(['isActive', 'name']);
        });

        Schema::create('pointRewardSettings', function (Blueprint $table) {
            $table->uuid('pointRewardSettingId')->primary();
            $table->unsignedInteger('earningAmount')->default(10000);
            $table->unsignedInteger('pointsAwarded')->default(1);
            $table->unsignedInteger('rewardThresholdPoints')->default(100);
            $table->unsignedInteger('rewardDiscountAmount')->default(10000);
            $table->boolean('isActive')->default(false);
            $table->uuid('createBy')->nullable();
            $table->uuid('updateBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
        });

        Schema::create('customerPointTransactions', function (Blueprint $table) {
            $table->uuid('customerPointTransactionId')->primary();
            $table->uuid('customerId');
            $table->uuid('transactionId')->nullable();
            $table->string('type', 20);
            $table->integer('points');
            $table->integer('balanceAfter');
            $table->string('description', 255)->nullable();
            $table->uuid('createBy')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->foreign('customerId')->references('customerId')->on('customers')->restrictOnDelete();
            $table->index(['customerId', 'createdAt']);
            $table->index('transactionId');
        });

        Schema::create('customerRewards', function (Blueprint $table) {
            $table->uuid('customerRewardId')->primary();
            $table->uuid('customerId');
            $table->uuid('earnedFromTransactionId')->nullable();
            $table->uuid('redeemedInTransactionId')->nullable();
            $table->unsignedInteger('pointsCost');
            $table->unsignedInteger('discountAmount');
            $table->string('status', 20)->default('available');
            $table->timestamp('earnedAt')->nullable();
            $table->timestamp('redeemedAt')->nullable();
            $table->timestamp('createdAt')->nullable();
            $table->timestamp('updatedAt')->nullable();
            $table->foreign('customerId')->references('customerId')->on('customers')->restrictOnDelete();
            $table->index(['customerId', 'status']);
            $table->index('earnedFromTransactionId');
            $table->index('redeemedInTransactionId');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customerRewards');
        Schema::dropIfExists('customerPointTransactions');
        Schema::dropIfExists('pointRewardSettings');
        Schema::dropIfExists('customers');
    }
};