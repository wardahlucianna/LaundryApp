<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\ProcessStage;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProcessStageController extends Controller
{
    public function options()
    {
        $processStages = ProcessStage::query()
            ->select(['processStageId', 'name', 'description', 'isActive'])
            ->orderBy('name')
            ->get()
            ->map(fn (ProcessStage $stage) => [
                'processStageId' => $stage->processStageId,
                'name' => $stage->name,
                'description' => $stage->description,
                'isActive' => (bool) $stage->isActive,
            ])
            ->values();

        return response()->json(['data' => $processStages]);
    }

    public function index(Request $request)
    {
        $query = ProcessStage::query()->orderBy('name');

        if ($search = trim($request->string('search')->toString())) {
            $query->where(fn ($builder) => $builder
                ->where('name', 'ilike', "%{$search}%"));
        }

        if ($request->has('isActive')) {
            $query->where('isActive', $request->boolean('isActive'));
        }

        $paginator = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return response()->json([
            'data' => $paginator->getCollection()->map(fn (ProcessStage $stage) => [
                'processStageId' => $stage->processStageId,
                'name' => $stage->name,
                'isActive' => (bool) $stage->isActive,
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
        $stage = ProcessStage::create($this->validatedData($request));
        return response()->json(['data' => $this->resource($stage)], 201);
    }

    public function show(ProcessStage $processStage)
    {
        return response()->json(['data' => $this->resource($processStage)]);
    }

    public function update(Request $request, ProcessStage $processStage)
    {
        $processStage->update($this->validatedData($request, $processStage));
        return response()->json(['data' => $this->resource($processStage->fresh())]);
    }

    public function destroy(ProcessStage $processStage)
    {
        if ($processStage->services()->exists()) {
            return response()->json([
                'message' => 'Tahapan proses masih digunakan oleh satu atau lebih layanan. Lepaskan mapping terlebih dahulu.',
            ], 422);
        }

        $processStage->delete();
        return response()->json(['message' => 'Tahapan proses berhasil dihapus.']);
    }

    private function resource(ProcessStage $stage): array
    {
        return [
            'processStageId' => $stage->processStageId,
            'name' => $stage->name,
            'description' => $stage->description,
            'isActive' => (bool) $stage->isActive,
        ];
    }

    private function validatedData(Request $request, ?ProcessStage $processStage = null): array
    {
        return $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('processStages', 'name')->ignore($processStage?->processStageId, 'processStageId'),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'isActive' => ['required', 'boolean'],
        ]);
    }
}
