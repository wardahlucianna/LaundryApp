<?php

namespace App\Http\Controllers\Api\Master\Access;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\Access\Role\StoreRoleRequest;
use App\Http\Requests\Master\Access\Role\UpdateRoleRequest;
use App\Models\Access\PermissionFeature;
use App\Models\Access\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoleController extends Controller
{
    public function index(Request $request)
    {
        $query = Role::query()->withCount('features')->orderBy('name');
        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('name', 'ilike', "%{$search}%"));
        }
        // Accept both camelCase and snake_case query parameters from FE.
        $statusFilter = $request->input('isActive', $request->input('is_active'));
        if ($statusFilter !== null && $statusFilter !== '') {
            $query->where('isActive', filter_var($statusFilter, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? ((string) $statusFilter === '1'));
        }
        $roles = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $roles->getCollection()->map(fn (Role $role) => [
                'roleId' => $role->roleId,
                'name' => $role->name,
                'isActive' => (bool) $role->isActive,
                'features_count' => (int) $role->features_count,
            ])->values(),
            'current_page' => $roles->currentPage(),
            'per_page' => $roles->perPage(),
            'last_page' => $roles->lastPage(),
            'total' => $roles->total(),
        ]);
    }

    public function store(StoreRoleRequest $request)
    {
        $data = $request->validated();
        $featureIds = $data['featureIds'] ?? [];
        unset($data['featureIds']);

        DB::transaction(function () use ($data, $featureIds) {
            $role = Role::create($data);

            if (strtoupper(trim($role->name)) !== 'SUPER ADMIN') {
                $this->syncFeaturesWithAudit($role, $featureIds);
            }
        });

        return response()->json(['message' => 'Posisi berhasil ditambahkan.'], 201);
    }

    public function featureOptions()
    {
        // Return only fields consumed by the role permission checklist.
        $features = PermissionFeature::query()
            ->select(['featureId', 'groupFeatureId', 'name', 'ordering'])
            ->with(['group' => function ($query) {
                $query->select(['groupFeatureId', 'name', 'ordering']);
            }])
            ->where('isActive', true)
            ->orderBy('ordering')
            ->orderBy('name')
            ->get();
        return response()->json([
            'data' => $features->map(fn ($feature) => [
                'featureId' => $feature->featureId,
                'name' => $feature->name,
                'ordering' => $feature->ordering,
                'group' => $feature->group ? [
                    'name' => $feature->group->name,
                    'ordering' => $feature->group->ordering,
                ] : null,
            ])->values(),
        ]);
    }

    public function show(Role $role)
    {
        $usersCount = $role->users()->count();

        // Ambil seluruh fitur dan sertakan status akses untuk role ini.
        $assignedFeatureIds = DB::table('roleFeatures')
            ->where('roleId', $role->roleId)
            ->pluck('featureId')
            ->mapWithKeys(fn ($featureId) => [strtolower((string) $featureId) => true]);

        $features = PermissionFeature::query()
            ->select(['featureId', 'groupFeatureId', 'name', 'ordering'])
            ->with(['group' => function ($query) {
                $query->select(['groupFeatureId', 'name', 'ordering']);
            }])
            ->orderBy('ordering')
            ->orderBy('name')
            ->get()
            ->map(fn ($feature) => [
                'featureId' => $feature->featureId,
                'name' => $feature->name,
                'ordering' => $feature->ordering,
                'group' => $feature->group ? [
                    'groupFeatureId' => $feature->group->groupFeatureId,
                    'name' => $feature->group->name,
                    'ordering' => $feature->group->ordering,
                ] : null,
                'hasAccess' => $assignedFeatureIds->has(strtolower((string) $feature->featureId)),
            ]);

        return response()->json([
            'data' => [
                'roleId' => $role->roleId,
                'name' => $role->name,
                'isActive' => $role->isActive,
                'usersCount' => $usersCount,
                'features' => $features,
            ],
        ]);
    }

    public function update(UpdateRoleRequest $request, Role $role)
    {
        $data = $request->validated();
        $featureIds = $data['featureIds'] ?? null;
        unset($data['featureIds']);

        DB::transaction(function () use ($role, $data, $featureIds) {
            // Set audit fields for every successful PUT, including requests
            // that only synchronize feature access and do not change role data.
            $role->fill($data);
            $role->updateBy = auth()->id();
            $role->updatedAt = now();
            $role->save();

            if ($featureIds !== null) {
                if (strtoupper(trim($role->name)) === 'SUPER ADMIN') {
                    throw ValidationException::withMessages(['role' => 'Hak akses SUPER ADMIN selalu penuh.']);
                }

                $this->syncFeaturesWithAudit($role, $featureIds);
            }

        });

        return response()->json(['message' => 'Posisi berhasil diperbarui.']);
    }

    /**
     * Synchronize role-feature assignments while preserving audit metadata.
     * Existing assignments are left untouched; only newly inserted rows receive
     * createBy/createdAt, and removed assignments are deleted.
     */
    private function syncFeaturesWithAudit(Role $role, array $featureIds): void
    {
        $featureIds = array_values(array_unique($featureIds));

        $existingFeatureIds = DB::table('roleFeatures')
            ->where('roleId', $role->roleId)
            ->pluck('featureId')
            ->all();

        $featureIdsToDelete = array_values(array_diff($existingFeatureIds, $featureIds));
        $featureIdsToInsert = array_values(array_diff($featureIds, $existingFeatureIds));

        if ($featureIdsToDelete !== []) {
            DB::table('roleFeatures')
                ->where('roleId', $role->roleId)
                ->whereIn('featureId', $featureIdsToDelete)
                ->delete();
        }

        $featureIdsToUpdate = array_values(array_intersect($existingFeatureIds, $featureIds));
        if ($featureIdsToUpdate !== []) {
            DB::table('roleFeatures')
                ->where('roleId', $role->roleId)
                ->whereIn('featureId', $featureIdsToUpdate)
                ->update([
                    'updateBy' => auth()->id(),
                    'updatedAt' => now(),
                ]);
        }

        if ($featureIdsToInsert !== []) {
            $createdAt = now();
            $userId = auth()->id();

            DB::table('roleFeatures')->insert(array_map(
                fn ($featureId) => [
                    'roleId' => $role->roleId,
                    'featureId' => $featureId,
                    'createBy' => $userId,
                    'createdAt' => $createdAt,
                ],
                $featureIdsToInsert
            ));
        }
    }

    public function destroy(Role $role)
    {
        DB::transaction(function () use ($role) {
            $role = Role::query()->whereKey($role->getKey())->lockForUpdate()->firstOrFail();
            if (strtoupper(trim($role->name)) === 'SUPER ADMIN') {
                throw ValidationException::withMessages(['role' => 'Peran SUPER ADMIN tidak dapat dihapus.']);
            }
            if ($role->users()->exists()) {
                throw ValidationException::withMessages(['role' => 'Peran masih digunakan oleh pengguna. Lepaskan peran dari seluruh pengguna terlebih dahulu.']);
            }
            if ($role->features()->exists()) {
                throw ValidationException::withMessages(['role' => 'Peran masih memiliki hak akses fitur. Hapus seluruh hak akses fitur terlebih dahulu.']);
            }
            $role->delete();
        });
        return response()->json(['message' => 'Peran berhasil dihapus.']);
    }

    public function syncFeatures(Request $request, Role $role)
    {
        $data = $request->validate([
            'featureIds' => ['present', 'array'],
            'featureIds.*' => ['uuid', 'exists:features,featureId'],
        ]);
        if (strtoupper(trim($role->name)) === 'SUPER ADMIN') {
            throw ValidationException::withMessages(['role' => 'Hak akses SUPERADMIN selalu penuh.']);
        }
        DB::transaction(fn () => $this->syncFeaturesWithAudit($role, $data['featureIds']));
        return response()->json(['data' => $role->load('features')]);
    }
}
