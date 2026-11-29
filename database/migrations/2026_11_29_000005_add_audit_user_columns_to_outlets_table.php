<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlets', function (Blueprint $table) {
            if (!Schema::hasColumn('outlets', 'createBy')) {
                $table->uuid('createBy')->nullable();
            }

            if (!Schema::hasColumn('outlets', 'updateBy')) {
                $table->uuid('updateBy')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('outlets', function (Blueprint $table) {
            $columns = [];

            if (Schema::hasColumn('outlets', 'updateBy')) {
                $columns[] = 'updateBy';
            }

            if (Schema::hasColumn('outlets', 'createBy')) {
                $columns[] = 'createBy';
            }

            if ($columns) {
                $table->dropColumn($columns);
            }
        });
    }
};
