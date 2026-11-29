<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $tables = [
        'services',
        'serviceOutletPrices',
        'processStages',
        'serviceProcessStages',
    ];

    public function up(): void
    {
        foreach ($this->tables as $tableName) {
            if (!Schema::hasTable($tableName)) {
                continue;
            }

            $addCreateBy = !Schema::hasColumn($tableName, 'createBy');
            $addUpdateBy = !Schema::hasColumn($tableName, 'updateBy');

            if (!$addCreateBy && !$addUpdateBy) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table) use ($addCreateBy, $addUpdateBy) {
                if ($addCreateBy) {
                    $table->uuid('createBy')->nullable();
                }

                if ($addUpdateBy) {
                    $table->uuid('updateBy')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        foreach ($this->tables as $tableName) {
            if (!Schema::hasTable($tableName)) {
                continue;
            }

            $columns = [];

            if (Schema::hasColumn($tableName, 'updateBy')) {
                $columns[] = 'updateBy';
            }

            if (Schema::hasColumn($tableName, 'createBy')) {
                $columns[] = 'createBy';
            }

            if ($columns !== []) {
                Schema::table($tableName, function (Blueprint $table) use ($columns) {
                    $table->dropColumn($columns);
                });
            }
        }
    }
};
