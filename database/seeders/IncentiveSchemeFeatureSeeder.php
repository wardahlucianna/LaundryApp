<?php

namespace Database\Seeders;

use App\Models\Access\PermissionFeature;
use App\Models\Access\PermissionGroup;
use App\Models\Access\Role;
use Illuminate\Database\Seeder;

class IncentiveSchemeFeatureSeeder extends Seeder
{
    public function run(): void
    {
        $group = PermissionGroup::firstOrCreate(
            ['name' => 'Master Data'],
            ['icon' => 'cilPeople', 'isActive' => true],
        );

        $feature = PermissionFeature::updateOrCreate(
            ['path' => '/incentive-schemes'],
            [
                'groupFeatureId' => $group->groupFeatureId,
                'name' => 'Master Insentif',
                'ordering' => 48,
                'menuType' => 'sidebar',
                'isActive' => true,
            ],
        );

        Role::query()
            ->whereIn('name', ['Super Admin', 'Administrator'])
            ->get()
            ->each(fn (Role $role) => $role->features()->syncWithoutDetaching([$feature->featureId]));

        $this->command?->info('Menu Master Insentif berhasil disiapkan.');
    }
}
