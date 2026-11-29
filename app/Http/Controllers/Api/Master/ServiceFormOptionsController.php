<?php

namespace App\\Http\\Controllers\\Api\\Master;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Master\\Outlet;
use App\\Models\\Master\\ProcessStage;
use App\\Models\\Master\\ServiceType;
use App\\Models\\Master\\Unit;

class ServiceFormOptionsController extends Controller
{
    public function __invoke()
    {
        return response()->json([
            'data' => [
                'serviceTypes' => ServiceType::query()
                    ->select(['serviceTypeId', 'name', 'icon', 'isActive'])
                    ->where('isActive', true)
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($item) => [
                        'serviceTypeId' => $item->serviceTypeId,
                        'name' => $item->name,
                        'icon' => $item->icon,
                        'isActive' => (bool) $item->isActive,
                    ]),
                'units' => Unit::query()
                    ->select(['unitId', 'name', 'symbol', 'isActive'])
                    ->where('isActive', true)
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($item) => [
                        'unitId' => $item->unitId,
                        'name' => $item->name,
                        'symbol' => $item->symbol,
                        'isActive' => (bool) $item->isActive,
                    ]),
                'outlets' => Outlet::query()
                    ->select(['outletId', 'name', 'isActive', 'isPrimary'])
                    ->orderByDesc('isPrimary')
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($item) => [
                        'outletId' => $item->outletId,
                        'name' => $item->name,
                        'isActive' => (bool) $item->isActive,
                        'isPrimary' => (bool) $item->isPrimary,
                    ]),
                'processStages' => ProcessStage::query()
                    ->select(['processStageId', 'name', 'description', 'isActive'])
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($item) => [
                        'processStageId' => $item->processStageId,
                        'name' => $item->name,
                        'description' => $item->description,
                        'isActive' => (bool) $item->isActive,
                    ]),
            ],
        ]);
    }
}
