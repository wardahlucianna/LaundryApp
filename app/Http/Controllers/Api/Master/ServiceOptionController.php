<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\IncentiveScheme;
use App\Models\Master\Service;
use Illuminate\Http\Request;

class ServiceOptionController extends Controller
{
    /**
     * Active services that have not been assigned to another incentive scheme.
     */
    public function incentiveOptions(Request $request)
    {
        $currentSchemeId = $request->query('incentiveSchemeId');
        $usedServiceIds = IncentiveScheme::query()
            ->when($currentSchemeId, fn ($query) => $query->where('incentiveSchemeId', '!=', $currentSchemeId))
            ->pluck('serviceId');

        $services = Service::query()
            ->select(['serviceId', 'name', 'unitId'])
            ->where('isActive', true)
            ->whereNotIn('serviceId', $usedServiceIds)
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
                'unit' => $service->unit ? ['symbol' => $service->unit->symbol] : null,
                'processStages' => $service->processStages->map(fn ($stage) => [
                    'processStageId' => $stage->processStageId,
                    'name' => $stage->name,
                ])->values(),
            ])
            ->values();

        return response()->json(['data' => $services]);
    }
}