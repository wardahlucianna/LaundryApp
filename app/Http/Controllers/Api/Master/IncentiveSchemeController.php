<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\IncentiveScheme;
use App\Models\Master\Service;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class IncentiveSchemeController extends Controller
{
    public function options()
    {
        return response()->json(['data' => IncentiveScheme::with('service:serviceId,name')
            ->orderBy('createdAt', 'desc')->get()->map(fn ($scheme) => [
                'incentiveSchemeId' => $scheme->incentiveSchemeId,
                'serviceId' => $scheme->serviceId,
                'name' => $scheme->service?->name,
            ])]);
    }

    public function index(Request $request)
    {
        $query = IncentiveScheme::with(['service:serviceId,name', 'periods.details'])
            ->orderBy('createdAt', 'desc');
        if ($search = trim($request->string('search')->toString())) {
            $query->whereHas('service', fn ($q) => $q->where('name', 'ilike', "%{$search}%"));
        }
        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->getCollection()->map(fn ($scheme) => [
                'incentiveSchemeId' => $scheme->incentiveSchemeId,
                'serviceId' => $scheme->serviceId,
                'service_name' => $scheme->service?->name,
                'period_count' => $scheme->periods->count(),
                'details_count' => $scheme->periods->sum(fn ($period) => $period->details->count()),
            ])->values(),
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
        $actorId = $request->user()?->getAuthIdentifier();

        $scheme = DB::transaction(function () use ($data, $actorId) {
            $scheme = IncentiveScheme::create(['serviceId' => $data['serviceId'], 'createBy' => $actorId]);
            $this->createPeriods($scheme, $data['periods'], $actorId);
            return $scheme;
        });

        return response()->json(['data' => $this->resource($scheme), 'message' => 'Master insentif berhasil dibuat.'], 201);
    }

    public function show(IncentiveScheme $incentiveScheme)
    {
        return response()->json(['data' => $this->resource($incentiveScheme)]);
    }

    public function update(Request $request, IncentiveScheme $incentiveScheme)
    {
        $data = $this->validatedData($request, $incentiveScheme);
        $actorId = $request->user()?->getAuthIdentifier();

        DB::transaction(function () use ($incentiveScheme, $data, $actorId) {
            $this->createPeriods($incentiveScheme, $data['periods'], $actorId);
        });

        return response()->json(['data' => $this->resource($incentiveScheme), 'message' => 'Tarif insentif berhasil diperbarui.']);
    }

    public function destroy(IncentiveScheme $incentiveScheme)
    {
        $incentiveScheme->delete();
        return response()->json(['message' => 'Master insentif berhasil dihapus.']);
    }

    private function validatedData(Request $request, ?IncentiveScheme $scheme = null): array
    {
        $validated = $request->validate([
            'serviceId' => ['required', 'uuid', Rule::exists('services', 'serviceId')->where(fn ($q) => $q->where('isActive', true)), Rule::unique('incentiveSchemes', 'serviceId')->ignore($scheme?->incentiveSchemeId, 'incentiveSchemeId')],
            'periods' => ['required', 'array', 'min:1', ...($scheme ? [] : ['max:1'])],
            'periods.*.startDate' => ['required', 'date'],
            'periods.*.endDate' => ['nullable', 'date'],
            'periods.*.rates' => ['required', 'array', 'min:1'],
            'periods.*.rates.*.processStageId' => ['distinct'],
            'periods.*.rates.*.processStageId' => ['required', 'uuid', 'exists:processStages,processStageId', 'distinct'],
            'periods.*.rates.*.amount' => ['required', 'numeric', 'min:0'],
        ]);

        if ($scheme && $scheme->serviceId !== $validated['serviceId']) {
            throw ValidationException::withMessages(['serviceId' => 'Layanan pada master insentif tidak dapat diganti.']);
        }

        $service = Service::with(['unit', 'processStages'])->findOrFail($validated['serviceId']);
        if (!$service->unit) {
            throw ValidationException::withMessages(['serviceId' => 'Satuan layanan belum tersedia.']);
        }

        foreach ($validated['periods'] as $i => $period) {
            if (!empty($period['endDate']) && $period['endDate'] < $period['startDate']) {
                throw ValidationException::withMessages(["periods.$i.endDate" => 'Tanggal akhir tidak boleh lebih awal dari tanggal mulai.']);
            }
            foreach ($period['rates'] as $j => $rate) {
                $stage = $service->processStages->firstWhere('processStageId', $rate['processStageId']);
                if (!$stage || !$stage->isActive) {
                    throw ValidationException::withMessages(["periods.$i.rates.$j.processStageId" => 'Tahapan tidak aktif atau bukan bagian dari layanan ini.']);
                }
            }
        }

        $periods = $validated['periods'];
        foreach ($periods as $i => $period) {
            foreach (array_slice($periods, $i + 1) as $other) {
                $aEnd = $period['endDate'] ?? '9999-12-31';
                $bEnd = $other['endDate'] ?? '9999-12-31';
                if ($period['startDate'] <= $bEnd && $other['startDate'] <= $aEnd) {
                    throw ValidationException::withMessages(['periods' => 'Periode tarif tidak boleh tumpang tindih.']);
                }
            }
        }

        return ['serviceId' => $validated['serviceId'], 'periods' => $periods];
    }

    private function createPeriods(IncentiveScheme $scheme, array $periods, ?string $actorId): void
    {
        foreach ($periods as $periodData) {
            $existing = $scheme->periods()->whereDate('startDate', $periodData['startDate'])->first();
            if (!$existing) {
                $newEnd = $periodData['endDate'] ?? '9999-12-31';
                $overlap = $scheme->periods()
                    ->whereDate('startDate', '<=', $newEnd)
                    ->where(function ($query) use ($periodData) {
                        $query->whereNull('endDate')
                            ->orWhereDate('endDate', '>=', $periodData['startDate']);
                    })
                    ->exists();
                if ($overlap) {
                    throw ValidationException::withMessages(['periods' => 'Periode tarif tidak boleh tumpang tindih dengan periode yang sudah tersimpan.']);
                }
            }
            if ($existing) {
                foreach ($periodData['rates'] as $rate) {
                    $detail = $existing->details()->where('processStageId', $rate['processStageId'])->first();
                    if (!$detail || (float) $detail->amount !== (float) $rate['amount']) {
                        throw ValidationException::withMessages(['periods' => 'Tarif periode yang sudah tersimpan tidak dapat diubah. Tambahkan periode baru untuk perubahan tarif.']);
                    }
                }
                continue;
            }

            $period = $scheme->periods()->create([
                'startDate' => $periodData['startDate'],
                'endDate' => $periodData['endDate'] ?? null,
                'createBy' => $actorId,
            ]);
            foreach ($periodData['rates'] as $rate) {
                $period->details()->create([
                    'processStageId' => $rate['processStageId'],
                    'amount' => $rate['amount'],
                    'createBy' => $actorId,
                ]);
            }
        }
    }

    private function resource(IncentiveScheme $scheme): array
    {
        $scheme->load(['service:serviceId,name,unitId', 'service.unit:unitId,name,symbol', 'periods.details.processStage']);
        return [
            'incentiveSchemeId' => $scheme->incentiveSchemeId,
            'serviceId' => $scheme->serviceId,
            'serviceName' => $scheme->service?->name,
            'unitName' => $scheme->service?->unit?->name,
            'unitSymbol' => $scheme->service?->unit?->symbol,
            'periods' => $scheme->periods->sortBy('startDate')->values()->map(fn ($period) => [
                'incentivePeriodId' => $period->incentivePeriodId,
                'startDate' => $period->startDate?->format('Y-m-d'),
                'endDate' => $period->endDate?->format('Y-m-d'),
                'rates' => $period->details->map(fn ($detail) => [
                    'incentivePeriodDetailId' => $detail->incentivePeriodDetailId,
                    'processStageId' => $detail->processStageId,
                    'processStageName' => $detail->processStage?->name,
                    'amount' => (string) $detail->amount,
                ])->values(),
            ]),
        ];
    }
}
