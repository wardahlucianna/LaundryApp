<?php

namespace App\Http\Controllers\Api\Master;

use App\Http\Controllers\Controller;
use App\Models\Master\PointRewardSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PointRewardSettingController extends Controller
{
    public function show()
    {
        return response()->json(['data' => PointRewardSetting::query()->first()]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'earningAmount' => ['required', 'integer', 'min:1'],
            'pointsAwarded' => ['required', 'integer', 'min:1'],
            'rewardThresholdPoints' => ['required', 'integer', 'min:1'],
            'rewardDiscountAmount' => ['required', 'integer', 'min:1'],
            'isActive' => ['required', 'boolean'],
        ]);

        $setting = DB::transaction(function () use ($data) {
            $setting = PointRewardSetting::query()->lockForUpdate()->first();
            if (!$setting) {
                return PointRewardSetting::create($data + ['createBy' => auth()->id()]);
            }
            $setting->update($data + ['updateBy' => auth()->id()]);
            return $setting->fresh();
        });

        return response()->json(['data' => $setting]);
    }
}