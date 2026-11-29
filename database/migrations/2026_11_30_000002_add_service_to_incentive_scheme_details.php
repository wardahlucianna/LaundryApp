<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('incentiveSchemeDetails', 'serviceId')) {
            Schema::table('incentiveSchemeDetails', function (Blueprint $table) {
                $table->foreignUuid('serviceId')
                    ->nullable()
                    ->after('incentiveSchemeId')
                    ->constrained('services', 'serviceId')
                    ->restrictOnDelete();

                $table->index(
                    ['incentiveSchemeId', 'serviceId', 'processStageId', 'startDate'],
                    'incentive_service_rates_lookup_idx'
                );
            });
        }

        Schema::table('incentiveSchemeDetails', function (Blueprint $table) {
            $table->string('calculationUnit', 20)->change();
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('incentiveSchemeDetails', 'serviceId')) {
            Schema::table('incentiveSchemeDetails', function (Blueprint $table) {
                $table->dropIndex('incentive_service_rates_lookup_idx');
                $table->dropForeign(['serviceId']);
                $table->dropColumn('serviceId');
            });
        }
    }
};
