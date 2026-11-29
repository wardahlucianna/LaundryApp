<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\IncentiveScheme;
use App\Models\Master\Service;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class IncentiveSchemeController extends Controller
{
    public function options()
    {
        return response()->json(['data' => IncentiveScheme::query()
            ->where('isActive', true)->orderBy('name')
            ->get(['incentiveSchemeId', 'name'])]);
    }

    public function index(Request $request)
    {
        $query = IncentiveScheme::query()->with(['details.service:serviceId,name'])->withCount('details')->orderBy('createdAt', 'desc');
        if ($search = trim($request->string('search')->toString())) {
            $query->where('name', 'ilike', "%{$search}%");
        }
        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }
        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->getCollection()->map(fn ($scheme) => [
                'incentiveSchemeId' => $scheme->incentiveSchemeId,
                'service_names' => $scheme->details->pluck('service.name')->filter()->unique()->values(),
                'details_count' => $scheme->details_count,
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
            $scheme = IncentiveScheme::create([
                ...$data['scheme'],
                'createBy' => $actorId,
            ]);
            $this->syncRates($scheme, $data['details'], $actorId);
            return $scheme;
        });

        return response()->json(['data' => $this->resource($scheme->fresh()), 'message' => 'Master insentif berhasil dibuat.'], 201);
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
            $incentiveScheme->update([
                ...$data['scheme'],
                'updateBy' => $actorId,
            ]);
            $this->syncRates($incentiveScheme, $data['details'], $actorId);
        });

        return response()->json(['data' => $this->resource($incentiveScheme->fresh()), 'message' => 'Master insentif berhasil diperbarui.']);
    }

    public function destroy(IncentiveScheme $incentiveScheme)
    {
        $incentiveScheme->update([
            'isActive' => false,
            'updateBy' => request()->user()?->getAuthIdentifier(),
        ]);
        return response()->json(['message' => 'Master insentif berhasil dinonaktifkan.']);
    }

    private function validatedData(Request $request, ?IncentiveScheme $scheme = null): array
    {
        $validated = $request->validate([
            'details' => ['required', 'array'],
            'details.*.serviceId' => ['required', 'uuid', Rule::exists('services', 'serviceId')->where(fn ($query) => $query->where('isActive', true))],
            'details.*.processStageId' => ['required', 'uuid', Rule::exists('processStages', 'processStageId')->where(fn ($query) => $query->where('isActive', true))],
            'details.*.amount' => ['required', 'numeric', 'min:0'],
            'details.*.startDate' => ['required', 'date'],
            'details.*.endDate' => ['nullable', 'date', 'after_or_equal:details.*.startDate'],
        ]);

        if (!$scheme && count($validated['details']) < 1) {
            throw ValidationException::withMessages(['details' => 'Tambahkan minimal satu tarif insentif.']);
        }

        $serviceIds = collect($validated['details'])->pluck('serviceId')->unique();
        if ($serviceIds->count() > 1) {
            throw ValidationException::withMessages([
                'details' => 'Satu pengaturan insentif hanya boleh menggunakan satu layanan. Tambahkan periode tarif untuk layanan yang sama.',
            ]);
        }

        foreach ($validated['details'] as $index => $rate) {
            if (!empty($rate['endDate']) && $rate['endDate'] < $rate['startDate']) {
                throw ValidationException::withMessages(['details' => 'Tanggal akhir tarif tidak boleh lebih awal dari tanggal mulai berlaku.']);
            }

            $service = Service::query()->with(['unit', 'processStages'])
                ->where('serviceId', $rate['serviceId'])
                ->where('isActive', true)
                ->first();

            if (!$service || !$service->unit) {
                throw ValidationException::withMessages(["details.{$index}.serviceId" => 'Layanan tidak aktif atau satuan layanan belum tersedia.']);
            }

            $stage = $service->processStages->firstWhere('processStageId', $rate['processStageId']);
            if (!$stage || !$stage->isActive) {
                throw ValidationException::withMessages(["details.{$index}.processStageId" => 'Tahapan yang dipilih tidak aktif atau tidak termasuk dalam layanan tersebut.']);
            }

            $validated['details'][$index]['serviceTypeId'] = $service->serviceTypeId;
            $validated['details'][$index]['calculationUnit'] = $service->unit->symbol;
        }

        // Close an earlier rate automatically when a later rate for the same
        // service and process stage is introduced.
        $rates = $validated['details'];
        foreach ($rates as $index => $rate) {
            $nextStart = null;
            foreach ($rates as $otherIndex => $other) {
                if ($index === $otherIndex
                    || $rate['serviceId'] !== $other['serviceId']
                    || $rate['processStageId'] !== $other['processStageId']
                    || $other['startDate'] <= $rate['startDate']) {
                    continue;
                }
                if ($nextStart === null || $other['startDate'] < $nextStart) {
                    $nextStart = $other['startDate'];
                }
            }

            if ($nextStart !== null) {
                $lastValidDate = date('Y-m-d', strtotime($nextStart . ' -1 day'));
                if (empty($rate['endDate']) || $rate['endDate'] > $lastValidDate) {
                    $rates[$index]['endDate'] = $lastValidDate;
                }
            }
        }

        foreach ($rates as $index => $rate) {
            foreach (array_slice($rates, $index + 1, null, true) as $other) {
                if ($rate['serviceId'] !== $other['serviceId'] || $rate['processStageId'] !== $other['processStageId']) continue;
                $aEnd = $rate['endDate'] ?? '9999-12-31';
                $bEnd = $other['endDate'] ?? '9999-12-31';
                if ($rate['startDate'] <= $bEnd && $other['startDate'] <= $aEnd) {
                    throw ValidationException::withMessages(['details' => 'Periode tarif untuk layanan dan tahapan yang sama tidak boleh tumpang tindih.']);
                }
            }
        }

        $validated['details'] = $rates;

        return [
            'scheme' => [
                // Internal identifier only; users manage rates by service and effective period.
                'name' => $scheme?->name ?? ('INS-' . Str::uuid()),
                'description' => null,
                'isActive' => $scheme?->isActive ?? true,
            ],
            'details' => $validated['details'],
        ];
    }

    private function syncRates(IncentiveScheme $scheme, array $rates, ?string $actorId): void
    {
        foreach ($rates as $rate) {
            $same = $scheme->details()
                ->where('serviceId', $rate['serviceId'])
                ->where('processStageId', $rate['processStageId'])
                ->whereDate('startDate', $rate['startDate'])
                ->lockForUpdate()
                ->first();

            if ($same) {
                // A rate's amount and identity are historical facts. Only allow
                // its end date to be shortened when a newer rate is introduced.
                if (
                    (float) $same->amount !== (float) $rate['amount']
                    || $same->calculationUnit !== $rate['calculationUnit']
                ) {
                    throw ValidationException::withMessages([
                        'details' => 'Tarif yang sudah tersimpan tidak dapat diubah. Tambahkan tarif baru dengan tanggal mulai berlaku yang baru.',
                    ]);
                }

                $requestedEndDate = $rate['endDate'] ?? null;
                $currentEndDate = $same->endDate?->format('Y-m-d');

                if ($requestedEndDate !== $currentEndDate) {
                    $canShorten = $requestedEndDate !== null
                        && ($currentEndDate === null || $requestedEndDate < $currentEndDate);

                    if (!$canShorten) {
                        throw ValidationException::withMessages([
                            'details' => 'Periode tarif lama tidak dapat diperpanjang atau dibuka kembali. Buat tarif baru untuk perubahan berikutnya.',
                        ]);
                    }

                    $same->update([
                        'endDate' => $requestedEndDate,
                        'updateBy' => $actorId,
                    ]);
                }

                continue;
            }

            $scheme->details()->create([
                ...$rate,
                'createBy' => $actorId,
            ]);
        }
    }

    private function resource(IncentiveScheme $scheme): array
    {
        return [
            'incentiveSchemeId' => $scheme->incentiveSchemeId,
            'name' => $scheme->name,
            'description' => $scheme->description,
            'isActive' => (bool) $scheme->isActive,
            'details' => $scheme->details()->with(['service:serviceId,name,unitId', 'service.unit:unitId,name,symbol', 'serviceType:serviceTypeId,name', 'processStage:processStageId,name'])
                ->orderBy('startDate')->get()->map(fn ($rate) => [
                    'incentiveSchemeDetailId' => $rate->incentiveSchemeDetailId,
                    'serviceId' => $rate->serviceId,
                    'serviceName' => $rate->service?->name,
                    'serviceTypeName' => $rate->serviceType?->name,
                    'processStageName' => $rate->processStage?->name,
                    'unitName' => $rate->service?->unit?->name,
                    'unitSymbol' => $rate->calculationUnit,
                    'processStageId' => $rate->processStageId,
                    'processStageName' => $rate->processStage?->name,
                    'calculationUnit' => $rate->calculationUnit,
                    'amount' => (string) $rate->amount,
                    'startDate' => $rate->startDate?->format('Y-m-d'),
                    'endDate' => $rate->endDate?->format('Y-m-d'),
                ])->values(),
        ];
    }
}
