<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('roleFeatures')) {
            return;
        }

        if (Schema::hasColumn('roleFeatures', 'createAt') && !Schema::hasColumn('roleFeatures', 'createdAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->renameColumn('createAt', 'createdAt');
            });
        } elseif (!Schema::hasColumn('roleFeatures', 'createdAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->timestamp('createdAt')->nullable();
            });
        }

        if (Schema::hasColumn('roleFeatures', 'updateAt') && !Schema::hasColumn('roleFeatures', 'updatedAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->renameColumn('updateAt', 'updatedAt');
            });
        } elseif (!Schema::hasColumn('roleFeatures', 'updatedAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->timestamp('updatedAt')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (!Schema::hasTable('roleFeatures')) {
            return;
        }

        if (Schema::hasColumn('roleFeatures', 'createdAt') && !Schema::hasColumn('roleFeatures', 'createAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->renameColumn('createdAt', 'createAt');
            });
        }

        if (Schema::hasColumn('roleFeatures', 'updatedAt') && !Schema::hasColumn('roleFeatures', 'updateAt')) {
            Schema::table('roleFeatures', function (Blueprint $table) {
                $table->renameColumn('updatedAt', 'updateAt');
            });
        }
    }
};
