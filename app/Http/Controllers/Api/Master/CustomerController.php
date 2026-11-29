<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\Customer;
use App\Models\Master\CustomerPointTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $query = Customer::query()->orderBy('name');
        if ($search = trim($request->string('search')->toString())) {
            $query->where(fn ($q) => $q
                ->where('customerCode', 'ilike', "%{$search}%")
                ->orWhere('name', 'ilike', "%{$search}%")
                ->orWhere('phone', 'ilike', "%{$search}%"));
        }
        if ($request->has('isActive')) $query->where('isActive', $request->boolean('isActive'));

        $page = $query->paginate(min(max($request->integer('per_page', 10), 1), 100));
        return response()->json([
            'data' => $page->items(),
            'current_page' => $page->currentPage(),
            'last_page' => $page->lastPage(),
            'total' => $page->total(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['customerCode'] = $this->nextCode();
        $data['pointBalance'] = 0;
        $customer = Customer::create($data);
        return response()->json(['data' => $customer], 201);
    }

    public function show(Customer $customer)
    {
        return response()->json([
            'data' => $customer,
            'pointTransactions' => $customer->pointTransactions()->latest('createdAt')->limit(20)->get(),
            'rewards' => $customer->rewards()->latest('earnedAt')->get(),
        ]);
    }

    public function update(Request $request, Customer $customer)
    {
        $customer->update($this->validated($request, $customer));
        return response()->json(['data' => $customer->fresh()]);
    }

    public function destroy(Customer $customer)
    {
        if ($customer->pointTransactions()->exists() || $customer->rewards()->exists()) {
            return response()->json(['message' => 'Pelanggan yang memiliki riwayat poin tidak dapat dihapus. Nonaktifkan pelanggan sebagai gantinya.'], 422);
        }
        $customer->delete();
        return response()->json(['message' => 'Pelanggan berhasil dihapus.']);
    }

    public function pointHistory(Customer $customer)
    {
        return response()->json(['data' => $customer->pointTransactions()->orderByDesc('createdAt')->paginate(20)]);
    }

    private function validated(Request $request, ?Customer $customer = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:2000'],
            'isActive' => ['sometimes', 'boolean'],
        ]);
    }

    private function nextCode(): string
    {
        do {
            $code = 'CUS-' . now()->format('ym') . '-' . Str::upper(Str::random(5));
        } while (Customer::where('customerCode', $code)->exists());
        return $code;
    }
}