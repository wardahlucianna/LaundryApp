<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\ServiceType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class ServiceTypeController extends Controller
{
    private const CACHE_TAG = 'service-types';
    private const CACHE_TTL_MINUTES = 30;

    public function options()
    {
        $serviceTypes = Cache::tags([self::CACHE_TAG])->remember(
            'service-types:options',
            now()->addMinutes(self::CACHE_TTL_MINUTES),
            fn () => ServiceType::query()
                ->select(['serviceTypeId', 'name', 'icon'])
                ->where('isActive', true)
                ->orderBy('name')
                ->get()
                ->map(fn ($item) => [
                    'serviceTypeId' => $item->serviceTypeId,
                    'name' => $item->name,
                    'icon' => $item->icon,
                ])
                ->values()
        );

        return response()->json(['data' => $serviceTypes]);
    }

    public function index(Request $request)
    {
        $search = trim($request->string('search')->toString());
        $hasActiveFilter = $request->has('isActive');
        $isActive = $hasActiveFilter ? $request->boolean('isActive') : null;
        $perPage = min(max($request->integer('per_page', 10), 1), 100);
        $page = max($request->integer('page', 1), 1);

        $cacheKey = 'service-types:index:'.md5(json_encode([
            'search' => $search,
            'hasIsActive' => $hasActiveFilter,
            'isActive' => $isActive,
            'perPage' => $perPage,
            'page' => $page,
        ]));

        $result = Cache::tags([self::CACHE_TAG])->remember(
            $cacheKey,
            now()->addMinutes(self::CACHE_TTL_MINUTES),
            function () use ($search, $hasActiveFilter, $isActive, $perPage) {
                $query = ServiceType::query()
                    ->select(['serviceTypeId', 'name', 'icon', 'isActive'])
                    ->orderBy('name');

                if ($search !== '') {
                    $query->where('name', 'ilike', "%{$search}%");
                }

                if ($hasActiveFilter) {
                    $query->where('isActive', $isActive);
                }

                $paginator = $query->paginate($perPage);

                return [
                    'data' => $paginator->items(),
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ];
            }
        );

        return response()->json($result);
    }

    public function store(Request $request)
    {
        $serviceType = ServiceType::create($this->validatedData($request));
        $this->clearServiceTypeCache();

        return response()->json(['data' => $serviceType], 201);
    }

    public function show(ServiceType $serviceType)
    {
        return response()->json([
            'data' => [
                'serviceTypeId' => $serviceType->serviceTypeId,
                'name' => $serviceType->name,
                'isActive' => (bool) $serviceType->isActive,
                'icon' => $serviceType->icon,
            ],
        ]);
    }

    public function update(Request $request, ServiceType $serviceType)
    {
        $serviceType->update($this->validatedData($request, $serviceType));
        $this->clearServiceTypeCache();

        return response()->json(['data' => $serviceType->fresh()]);
    }

    public function destroy(ServiceType $serviceType)
    {
        $serviceType->delete();
        $this->clearServiceTypeCache();

        return response()->json(['message' => 'Jenis layanan berhasil dihapus.']);
    }

    private function clearServiceTypeCache(): void
    {
        Cache::tags([self::CACHE_TAG])->flush();
    }

    private function validatedData(Request $request, ?ServiceType $serviceType = null): array
    {
        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('serviceTypes', 'name')->ignore($serviceType?->serviceTypeId, 'serviceTypeId'),
            ],
            'icon' => ['required', 'string', 'max:20'],
            'isActive' => ['sometimes', 'boolean'],
        ]);
    }
}
