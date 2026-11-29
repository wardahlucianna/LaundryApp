<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            FeatureSeeder::class,
            ServiceTypeFeatureSeeder::class,
            UnitSeeder::class,
            ProcessStageSeeder::class,
            ProcessStageFeatureSeeder::class,
            IncentiveSchemeFeatureSeeder::class,
            PointRewardFeatureSeeder::class,
        ]);
    }
}
