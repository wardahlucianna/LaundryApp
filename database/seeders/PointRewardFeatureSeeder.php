<?php

namespace Database\Seeders;

use App\Models\Access\PermissionFeature;
use App\Models\Access\PermissionGroup;
use App\Models\Access\Role;
use Illuminate\Database\Seeder;

class PointRewardFeatureSeeder extends Seeder
{
    public function run(): void
    {
        $group = PermissionGroup::firstOrCreate(
            ['name' => 'Pengaturan'],
            ['icon' => 'cilSettings', 'isActive' => true],
        );

        $feature = PermissionFeature::updateOrCreate(
            ['path' => '/point-reward-settings'],
            [
                'groupFeatureId' => $group->groupFeatureId,
                'name' => 'Pengaturan Poin & Reward',
                'ordering' => 95,
                'menuType' => 'sidebar',
                'isActive' => true,
            ],
        );

        Role::query()
            ->whereIn('name', ['Super Admin', 'Administrator'])
            ->get()
            ->each(fn (Role $role) => $role->features()->syncWithoutDetaching([$feature->featureId]));

        $this->command?->info('Menu Pengaturan Poin & Reward berhasil disiapkan.');
    }
}