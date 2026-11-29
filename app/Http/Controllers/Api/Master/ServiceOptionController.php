<?php

namespace App\\Http\\Controllers\\Api\\Master;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Master\\Service;

class ServiceOptionController extends Controller
{
    /**
     * Minimal service options used by the incentive scheme form.
     */
    public function incentiveOptions()
    {
        $services = Service::query()
            ->select(['serviceId', 'name', 'unitId'])
            ->where('isActive', true)
            ->with([
                'unit:unitId,symbol',
                'processStages' => fn ($query) => $query
                    ->select(['processStages.processStageId', 'processStages.name'])
                    ->where('processStages.isActive', true)
                    ->orderBy('serviceProcessStages.sequence'),
            ])
            ->orderBy('name')
            ->get()
            ->map(fn (Service $service) => [
                'serviceId' => $service->serviceId,
                'name' => $service->name,
                'unit' => $service->unit ? [
                    'symbol' => $service->unit->symbol,
                ] : null,
                'processStages' => $service->processStages->map(fn ($stage) => [
                    'processStageId' => $stage->processStageId,
                    'name' => $stage->name,
                ])->values(),
            ])
            ->values();

        return response()->json(['data' => $services]);
    }
}
