<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\IncentiveScheme;
use App\Models\Master\IncentivePeriod;
use App\Models\Master\Service;
use Carbon\Carbon;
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
        $query = IncentiveScheme::query()
            ->with('service:serviceId,name')
            ->withCount(['periods as period_count'])
            ->addSelect([
                'details_count' => DB::table('incentivePeriods')
                    ->join('incentivePeriodDetails', 'incentivePeriodDetails.incentivePeriodId', '=', 'incentivePeriods.incentivePeriodId')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('incentivePeriods.incentiveSchemeId', 'incentiveSchemes.incentiveSchemeId'),
            ])
            ->orderBy('createdAt', 'desc');
        if ($request->input('status') === 'active') {
            $query->whereHas('periods', fn ($q) => $q->whereDate('startDate', '<=', Carbon::today())
                ->where(fn ($dates) => $dates->whereNull('endDate')->orWhereDate('endDate', '>=', Carbon::today())));
        } elseif ($request->input('status') === 'inactive') {
            $query->whereDoesntHave('periods', fn ($q) => $q->whereDate('startDate', '<=', Carbon::today())
                ->where(fn ($dates) => $dates->whereNull('endDate')->orWhereDate('endDate', '>=', Carbon::today())));
        }
        if ($search = trim($request->string('search')->toString())) {
            $query->whereHas('service', fn ($q) => $q->where('name', 'ilike', "%{$search}%"));
        }
        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->getCollection()->map(fn ($scheme) => [
                'incentiveSchemeId' => $scheme->incentiveSchemeId,
                'serviceId' => $scheme->serviceId,
                'service_name' => $scheme->service?->name,
                'period_count' => (int) $scheme->period_count,
                'details_count' => (int) $scheme->details_count,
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
            $incentiveScheme->forceFill(['updateBy' => $actorId])->save();
            $this->createPeriods($incentiveScheme, $data['periods'], $actorId);
        });

        return response()->json(['data' => $this->resource($incentiveScheme), 'message' => 'Tarif insentif berhasil diperbarui.']);
    }

    public function destroyPeriod(IncentiveScheme $incentiveScheme, IncentivePeriod $incentivePeriod)
    {
        abort_unless($incentivePeriod->incentiveSchemeId === $incentiveScheme->incentiveSchemeId, 404);

        if (Carbon::parse($incentivePeriod->startDate)->lte(Carbon::today())) {
            throw ValidationException::withMessages([
                'period' => 'Periode tarif yang sudah mulai berlaku tidak dapat dihapus.',
            ]);
        }

        DB::transaction(function () use ($incentivePeriod) {
            $incentivePeriod->details()->delete();
            $incentivePeriod->delete();
        });

        return response()->json(['message' => 'Periode tarif mendatang berhasil dihapus.']);
    }

    public function destroy(IncentiveScheme $incentiveScheme)
    {
        foreach ($incentiveScheme->periods as $period) {
            if ($this->isPeriodUsed($period->incentivePeriodId)) {
                throw ValidationException::withMessages([
                    'incentiveScheme' => 'Tarif insentif tidak dapat dihapus karena salah satu periodenya sudah digunakan pada transaksi. Pertahankan data tarif sebagai riwayat.',
                ]);
            }
        }

        DB::transaction(function () use ($incentiveScheme) {
            foreach ($incentiveScheme->periods as $period) {
                $period->details()->delete();
                $period->delete();
            }
            $incentiveScheme->delete();
        });

        return response()->json(['message' => 'Master insentif beserta seluruh periodenya berhasil dihapus.']);
    }

    private function validatedData(Request $request, ?IncentiveScheme $scheme = null): array
    {
        $validated = $request->validate([
            'serviceId' => ['required', 'uuid', Rule::exists('services', 'serviceId')->where(fn ($q) => $q->where('isActive', true)), Rule::unique('incentiveSchemes', 'serviceId')->ignore($scheme?->incentiveSchemeId, 'incentiveSchemeId')],
            'periods' => ['required', 'array', 'min:1', 'max:1'],
            'periods.*.incentivePeriodId' => ['nullable', 'uuid', 'exists:incentivePeriods,incentivePeriodId'],
            'periods.*.startDate' => ['required', 'date'],
            'periods.*.endDate' => ['nullable', 'date'],
            'periods.*.rates' => ['required', 'array', 'min:1'],
            'periods.*.rates.*.processStageId' => ['required', 'uuid', 'exists:processStages,processStageId', 'distinct'],
            'periods.*.rates.*.amount' => ['required', 'integer', 'min:0'],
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
            $existing = !empty($periodData['incentivePeriodId'])
                ? $scheme->periods()->where('incentivePeriodId', $periodData['incentivePeriodId'])->first()
                : $scheme->periods()->whereDate('startDate', $periodData['startDate'])->first();
            if (!empty($periodData['incentivePeriodId']) && !$existing) {
                throw ValidationException::withMessages(['periods' => 'Periode tarif tidak ditemukan pada layanan ini.']);
            }
            if (!$existing) {
                // Jika periode sebelumnya tidak memiliki tanggal akhir, tutup otomatis
                // sehari sebelum periode baru mulai agar rentang tarif berurutan.
                $previousOpenPeriod = $scheme->periods()
                    ->whereNull('endDate')
                    ->whereDate('startDate', '<', $periodData['startDate'])
                    ->orderByDesc('startDate')
                    ->first();

                if ($previousOpenPeriod) {
                    $previousOpenPeriod->update([
                        'endDate' => Carbon::parse($periodData['startDate'])->subDay()->toDateString(),
                        'updateBy' => $actorId,
                    ]);
                }

                $newEnd = $periodData['endDate'] ?? '9999-12-31';
                $overlap = $scheme->periods()
                    ->whereDate('startDate', '<=', $newEnd)
                    ->where(function ($query) use ($periodData) {
                        $query->whereNull('endDate')
                            ->orWhereDate('endDate', '>=', $periodData['startDate']);
                    })
                    ->exists();
                if ($overlap) {
                    throw ValidationException::withMessages(['periods' => 'Rentang tanggal periode baru masih bertabrakan dengan periode lain. Periksa tanggal mulai dan akhir periode yang sudah tersimpan.']);
                }
            }
            if ($existing) {
                // Periode yang sudah berakhir menjadi riwayat dan tidak boleh dikoreksi.
                // Periode aktif (endDate null atau belum lewat) dan periode mendatang tetap dapat diedit.
                if ($existing->endDate && Carbon::parse($existing->endDate)->lt(Carbon::today())) {
                    throw ValidationException::withMessages(['periods' => 'Riwayat tarif yang sudah berakhir tidak dapat dikoreksi. Tambahkan periode tarif baru untuk perubahan berikutnya.']);
                }
                $newEnd = $periodData['endDate'] ?? '9999-12-31';
                $overlap = $scheme->periods()
                    ->where('incentivePeriodId', '!=', $existing->incentivePeriodId)
                    ->whereDate('startDate', '<=', $newEnd)
                    ->where(function ($query) use ($periodData) {
                        $query->whereNull('endDate')->orWhereDate('endDate', '>=', $periodData['startDate']);
                    })->exists();
                if ($overlap) {
                    throw ValidationException::withMessages(['periods' => 'Periode tarif tidak boleh tumpang tindih dengan periode lain.']);
                }
                $existing->update([
                    'startDate' => $periodData['startDate'],
                    'endDate' => $periodData['endDate'] ?? null,
                    'updateBy' => $actorId,
                ]);
                $submittedStageIds = collect($periodData['rates'])->pluck('processStageId')->all();
                $existing->details()->whereNotIn('processStageId', $submittedStageIds)->delete();
                foreach ($periodData['rates'] as $rate) {
                    $detail = $existing->details()->firstOrNew([
                        'processStageId' => $rate['processStageId'],
                    ]);
                    $detail->amount = (int) $rate['amount'];
                    $detail->save();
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
                    'amount' => (int) $rate['amount'],
                    'createBy' => $actorId,
                ]);
            }
        }
    }

    private function isPeriodUsed(string $periodId): bool
    {
        $references = DB::select("SELECT table_schema, table_name, column_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name IN ('incentivePeriodId', 'incentivePeriodDetailId') AND table_name NOT IN ('incentivePeriods', 'incentivePeriodDetails')");
        foreach ($references as $reference) {
            $column = $reference->column_name;
            $table = $reference->table_schema . '.' . $reference->table_name;
            $query = DB::table($table);
            if ($column === 'incentivePeriodId' && $query->where($column, $periodId)->exists()) return true;
            if ($column === 'incentivePeriodDetailId') {
                $detailIds = DB::table('incentivePeriodDetails')->where('incentivePeriodId', $periodId)->pluck('incentivePeriodDetailId');
                if ($detailIds->isNotEmpty() && $query->whereIn($column, $detailIds)->exists()) return true;
            }
        }
        return false;
    }

    private function resource(IncentiveScheme $scheme): array
    {
        $scheme->load(['service:serviceId,name,unitId', 'service.unit:unitId,name,symbol', 'service.processStages', 'periods.details.processStage']);
        $stageOrder = $scheme->service?->processStages
            ->sortBy(fn ($stage) => $stage->pivot?->sequence ?? PHP_INT_MAX)
            ->pluck('processStageId')
            ->values() ?? collect();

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
                'status' => Carbon::today()->toDateString() >= $period->startDate?->toDateString() && (!$period->endDate || Carbon::today()->toDateString() <= $period->endDate->toDateString()) ? 'active' : (Carbon::today()->toDateString() < $period->startDate?->toDateString() ? 'upcoming' : 'ended'),
                'rates' => $period->details->sortBy(fn ($detail) => ($position = $stageOrder->search($detail->processStageId)) === false ? PHP_INT_MAX : $position)->map(fn ($detail) => [
                    'incentivePeriodDetailId' => $detail->incentivePeriodDetailId,
                    'processStageId' => $detail->processStageId,
                    'processStageName' => $detail->processStage?->name,
                    'amount' => (int) $detail->amount,
                ])->values(),
            ]),
        ];
    }
}
