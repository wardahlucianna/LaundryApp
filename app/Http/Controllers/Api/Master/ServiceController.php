<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\Service;
use App\Models\Master\IncentiveScheme;
use App\Models\Master\Outlet;
use App\Models\Master\ServiceOutletPrice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ServiceController extends Controller
{
    public function index(Request $request)
    {
        $query = Service::query()
            ->with(['unit:unitId,name,symbol', 'processStages'])
            ->orderBy('name');

        if ($search = trim($request->string('search')->toString())) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($request->filled('serviceTypeId')) {
            $query->where('serviceTypeId', $request->string('serviceTypeId')->toString());
        }

        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }

        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->getCollection()->map(fn (Service $service) => $this->listResource($service))->values(),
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
        $data = $this->validatedData($request);
        $service = DB::transaction(function () use ($data) {
            $service = Service::create(collect($data)->except(['prices', 'processStageIds'])->all());
            $this->syncPrices($service, $data['prices']);
            $this->syncProcessStages($service, $data['processStageIds'] ?? []);
            return $service;
        });

        return response()->json(['data' => $this->resource($service->fresh()->load([
            'serviceType:serviceTypeId,name,icon', 'unit:unitId,name,symbol',
            'outletPrices.outlet:outletId,name', 'processStages' => fn ($builder) => $builder->orderBy('serviceProcessStages.sequence'),
        ]))], 201);
    }

    public function show(Service $service)
    {
        $service->load([
            'serviceType:serviceTypeId,name,icon',
            'unit:unitId,name,symbol',
            'outletPrices.outlet:outletId,name',
            'processStages' => fn ($builder) => $builder->orderBy('serviceProcessStages.sequence'),
        ]);

        $today = now()->toDateString();
        $activeScheme = IncentiveScheme::query()
            ->where('serviceId', $service->serviceId)
            ->with(['periods' => fn ($query) => $query
                ->whereDate('startDate', '<=', $today)
                ->where(fn ($periodQuery) => $periodQuery
                    ->whereNull('endDate')
                    ->orWhereDate('endDate', '>=', $today))
                ->with('details.processStage')
                ->orderByDesc('startDate')])
            ->first();

        $activePeriod = $activeScheme?->periods->first();
        $data = $this->resource($service);
        $data['outlets'] = Outlet::query()
            ->where('isActive', true)
            ->orderBy('name')
            ->get(['outletId', 'name'])
            ->values();
        $data['activeIncentive'] = $activePeriod ? [
            'startDate' => $activePeriod->startDate?->format('Y-m-d'),
            'endDate' => $activePeriod->endDate?->format('Y-m-d'),
            'rates' => $activePeriod->details->map(fn ($detail) => [
                'processStageId' => $detail->processStageId,
                'processStageName' => $detail->processStage?->name,
                'amount' => (int) $detail->amount,
            ])->values(),
        ] : null;

        return response()->json(['data' => $data]);
    }

    public function update(Request $request, Service $service)
    {
        $data = $this->validatedData($request, $service);
        $service = DB::transaction(function () use ($data, $service) {
            $service->update(collect($data)->except(['prices', 'processStageIds'])->all());
            $this->syncPrices($service, $data['prices']);
            $this->syncProcessStages($service, $data['processStageIds'] ?? []);
            return $service;
        });

        return response()->json(['data' => $this->resource($service->fresh()->load([
            'serviceType:serviceTypeId,name,icon', 'unit:unitId,name,symbol',
            'outletPrices.outlet:outletId,name', 'processStages' => fn ($builder) => $builder->orderBy('serviceProcessStages.sequence'),
        ]))]);
    }

    public function destroy(Service $service)
    {
        $service->delete();
        return response()->json(['message' => 'Layanan berhasil dihapus.']);
    }

    private function validatedData(Request $request, ?Service $service = null): array
    {
        return $request->validate([
            'serviceTypeId' => ['required', 'uuid', 'exists:serviceTypes,serviceTypeId'],
            'unitId' => ['required', 'uuid', 'exists:units,unitId'],
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('services', 'name')
                    ->where(fn ($query) => $query->where('serviceTypeId', $request->input('serviceTypeId')))
                    ->ignore($service?->serviceId, 'serviceId'),
            ],
            'hasMinimumOrder' => ['required', 'boolean'],
            'minimumOrder' => ['required_if:hasMinimumOrder,true', 'nullable', 'integer', 'min:1', 'max:99999999'],
            'duration' => ['required', 'integer', 'min:1', 'max:3650'],
            'durationUnit' => ['required', Rule::in(['Jam', 'Hari'])],
            'isActive' => ['required', 'boolean'],
            'prices' => ['required', 'array', 'min:1'],
            'prices.*.outletId' => ['required', 'uuid', 'distinct', 'exists:outlets,outletId'],
            'prices.*.price' => ['required', 'numeric', 'min:1', 'max:999999999999.99'],
            'processStageIds' => ['required', 'array', 'min:1'],
            'processStageIds.*' => [
                'required',
                'uuid',
                'distinct',
                Rule::exists('processStages', 'processStageId')
                    ->where(fn ($query) => $query->where('isActive', true)),
            ],
        ]);
    }

    private function syncPrices(Service $service, array $prices): void
    {
        $submittedIds = collect($prices)->pluck('outletId')->all();
        $service->outletPrices()
            ->whereHas('outlet', fn ($query) => $query->where('isActive', true))
            ->whereNotIn('outletId', $submittedIds)
            ->delete();

        foreach ($prices as $price) {
            ServiceOutletPrice::updateOrCreate(
                ['serviceId' => $service->serviceId, 'outletId' => $price['outletId']],
                ['price' => $price['price']],
            );
        }
    }

    private function syncProcessStages(Service $service, array $processStageIds): void
    {
        $service->processStages()->detach();
        foreach (array_values($processStageIds) as $index => $processStageId) {
            $service->processStages()->attach($processStageId, [
                'serviceProcessStageId' => (string) \Illuminate\Support\Str::uuid(),
                'sequence' => $index + 1,
            ]);
        }
    }

    private function listResource(Service $service): array
    {
        return [
            'serviceId' => $service->serviceId,
            'serviceTypeId' => $service->serviceTypeId,
            'name' => $service->name,
            'unit' => $service->unit ? [
                'name' => $service->unit->name,
                'symbol' => $service->unit->symbol,
            ] : null,
            'processStages' => $service->processStages->map(fn ($stage) => [
                'processStageId' => $stage->processStageId,
                'name' => $stage->name,
                'isActive' => (bool) $stage->isActive,
                'sequence' => (int) $stage->pivot->sequence,
            ])->values(),
            'hasMinimumOrder' => (bool) $service->hasMinimumOrder,
            'minimumOrder' => $service->hasMinimumOrder ? (int) $service->minimumOrder : null,
            'duration' => $service->duration,
            'durationUnit' => $service->durationUnit,
            'isActive' => (bool) $service->isActive,
        ];
    }

    private function resource(Service $service, bool $includeMasterRelations = true): array
    {
        $data = [
            'serviceId' => $service->serviceId,
            'serviceTypeId' => $service->serviceTypeId,
            'unitId' => $service->unitId,
            'name' => $service->name,
            'hasMinimumOrder' => (bool) $service->hasMinimumOrder,
            'minimumOrder' => $service->hasMinimumOrder ? (int) $service->minimumOrder : null,
            'duration' => $service->duration,
            'durationUnit' => $service->durationUnit,
            'isActive' => $service->isActive,
            'prices' => $service->outletPrices->map(fn ($price) => [
                'serviceOutletPriceId' => $price->serviceOutletPriceId,
                'outletId' => $price->outletId,
                'outlet' => $price->outlet?->name,
                'price' => (float) $price->price,
            ])->values(),
            'processStages' => $service->processStages->map(fn ($stage) => [
                'processStageId' => $stage->processStageId,
                'name' => $stage->name,
                'sequence' => (int) $stage->pivot->sequence,
            ])->values(),
        ];

        if ($includeMasterRelations) {
            $data['serviceType'] = $service->serviceType;
            $data['unit'] = $service->unit;
        }

        return $data;
    }
}
