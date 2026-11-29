<?php

namespace Database\Seeders;

use App\Models\Access\PermissionFeature;
use App\Models\Access\PermissionGroup;
use App\Models\Access\Role;
use Illuminate\Database\Seeder;

class ProcessStageFeatureSeeder extends Seeder
{
    public function run(): void
    {
        $group = PermissionGroup::firstOrCreate(
            ['name' => 'Master Data'],
            ['icon' => 'cilPeople', 'isActive' => true],
        );

        $feature = PermissionFeature::updateOrCreate(
            ['path' => '/process-stages'],
            [
                'groupFeatureId' => $group->groupFeatureId,
                'name' => 'Tahapan Proses',
                'ordering' => 47,
                'menuType' => 'sidebar',
                'isActive' => true,
            ],
        );

        Role::query()
            ->whereIn('name', ['Super Admin', 'Administrator'])
            ->get()
            ->each(fn (Role $role) => $role->features()->syncWithoutDetaching([$feature->featureId]));

        $this->command?->info('Menu Master Tahapan Proses berhasil disiapkan.');
    }
}
