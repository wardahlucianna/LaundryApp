<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\ServiceType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ServiceTypeController extends Controller
{
    public function options()
    {
        $serviceTypes = ServiceType::query()
            ->select(['serviceTypeId', 'name', 'icon', 'isActive'])
            ->where('isActive', true)
            ->orderBy('name')
            ->get()
            ->map(fn ($item) => [
                'serviceTypeId' => $item->serviceTypeId,
                'name' => $item->name,
                'icon' => $item->icon,
                'isActive' => (bool) $item->isActive,
            ])
            ->values();

        return response()->json(['data' => $serviceTypes]);
    }

    public function index(Request $request)
    {
        $query = ServiceType::query()
            ->select(['serviceTypeId', 'name', 'icon', 'isActive'])
            ->orderBy('name');

        if ($search = trim($request->string('search')->toString())) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }

        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->items(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ]);
    }

    public function store(Request $request)
    {
        $serviceType = ServiceType::create($this->validatedData($request));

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

        return response()->json(['data' => $serviceType->fresh()]);
    }

    public function destroy(ServiceType $serviceType)
    {
        $serviceType->delete();

        return response()->json(['message' => 'Jenis layanan berhasil dihapus.']);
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
