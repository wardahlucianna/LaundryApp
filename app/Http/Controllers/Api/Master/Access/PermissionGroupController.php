<?php

namespace App\Http\Controllers\Api\Master\Access;

use App\Http\Controllers\Controller;
use App\Models\Access\PermissionGroup;
use Illuminate\Http\Request;

class PermissionGroupController extends Controller
{
    public function index(Request $request)
    {
        // FE melakukan pencarian, filter status, dan pagination secara lokal.
        // Karena itu BE cukup mengirim daftar data tanpa metadata paginator.
        $perPage = min(max($request->integer('per_page', 100), 1), 100);

        $groups = PermissionGroup::query()
            ->select(['groupFeatureId', 'icon', 'name', 'ordering', 'isActive'])
            ->withCount('features')
            ->orderBy('ordering')
            ->orderBy('name')
            ->limit($perPage)
            ->get()
            ->map(fn (PermissionGroup $group) => [
                'groupFeatureId' => $group->groupFeatureId,
                'icon' => $group->icon,
                'name' => $group->name,
                'ordering' => $group->ordering,
                'isActive' => $group->isActive,
                'features_count' => $group->features_count,
            ]);

        return response()->json(['data' => $groups]);
    }

    /**
     * Daftar khusus halaman Manajemen Kelompok Fitur.
     * Field disesuaikan dengan kolom yang ditampilkan pada tabel FE.
     */
    public function managementIndex(Request $request)
    {
        $perPage = min(max($request->integer('per_page', 100), 1), 100);

        $groups = PermissionGroup::query()
            ->select(['groupFeatureId', 'icon', 'name', 'ordering', 'isActive'])
            ->withCount('features')
            ->orderBy('ordering')
            ->orderBy('name')
            ->limit($perPage)
            ->get();

        return response()->json(['data' => $groups]);
    }

    /**
     * Daftar kelompok fitur dengan pagination dan filter di sisi server.
     */
    public function managementPaginatedIndex(Request $request)
    {
        $perPage = min(max($request->integer('per_page', 10), 1), 100);

        $query = PermissionGroup::query()
            ->select(['groupFeatureId', 'icon', 'name', 'ordering', 'isActive'])
            ->withCount('features')
            ->orderBy('ordering')
            ->orderBy('name');

        if ($search = $request->string('search')->toString()) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }

        $paginator = $query->paginate($perPage);

        return response()->json([
            'current_page' => $paginator->currentPage(),
            'data' => $paginator->getCollection()->map(fn (PermissionGroup $group) => [
                'groupFeatureId' => $group->groupFeatureId,
                'icon' => $group->icon,
                'name' => $group->name,
                'isActive' => $group->isActive,
                'features_count' => $group->features_count,
            ]),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ]);
    }

    /**
     * Detail khusus form tambah/ubah Kelompok Fitur.
     */
    public function managementForm(PermissionGroup $permissionGroup)
    {
        return response()->json([
            'data' => [
                'groupFeatureId' => $permissionGroup->groupFeatureId,
                'name' => $permissionGroup->name,
                'icon' => $permissionGroup->icon,
                'ordering' => $permissionGroup->ordering,
                'isActive' => $permissionGroup->isActive,
            ],
        ]);
    }

    public function options(Request $request)
    {
        $selectedId = $request->query('selectedId');

        $groups = PermissionGroup::query()
            ->select(['groupFeatureId', 'name'])
            ->where(function ($query) use ($selectedId) {
                $query->where('isActive', true);

                if ($selectedId) {
                    $query->orWhere('groupFeatureId', $selectedId);
                }
            })
            ->orderBy('ordering')
            ->orderBy('name')
            ->get()
            ->map(fn (PermissionGroup $group) => [
                'groupFeatureId' => $group->groupFeatureId,
                'name' => $group->name,
            ]);

        return response()->json(['data' => $groups]);
    }

    public function show(PermissionGroup $permissionGroup)
    {
        // Form edit hanya membutuhkan field berikut.
        return response()->json([
            'data' => [
                'groupFeatureId' => $permissionGroup->groupFeatureId,
                'name' => $permissionGroup->name,
                'icon' => $permissionGroup->icon,
                'ordering' => $permissionGroup->ordering,
                'isActive' => $permissionGroup->isActive,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'icon' => ['required', 'string', 'max:80'],
            'ordering' => ['required', 'integer', 'min:1'],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        PermissionGroup::create($data);

        return response()->json(['message' => 'Kelompok fitur berhasil ditambahkan.'], 201);
    }

    public function update(Request $request, PermissionGroup $permissionGroup)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'icon' => ['sometimes', 'required', 'string', 'max:80'],
            'ordering' => ['sometimes', 'required', 'integer', 'min:1'],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        $permissionGroup->update($data);

        return response()->json(['message' => 'Kelompok fitur berhasil diperbarui.']);
    }

    public function destroy(PermissionGroup $permissionGroup)
    {
        if ($permissionGroup->features()->exists()) {
            return response()->json([
                'message' => 'Kelompok masih memiliki fitur. Pindahkan atau hapus fiturnya terlebih dahulu.',
            ], 422);
        }

        $permissionGroup->delete();

        return response()->json(['message' => 'Kelompok fitur berhasil dihapus.']);
    }
}
