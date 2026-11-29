<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class PointRewardSetting extends Model
{
    protected $table = 'pointRewardSettings';
    protected $primaryKey = 'pointRewardSettingId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $fillable = ['earningAmount', 'pointsAwarded', 'rewardThresholdPoints', 'rewardDiscountAmount', 'isActive', 'createBy', 'updateBy'];
    protected $casts = ['earningAmount' => 'integer', 'pointsAwarded' => 'integer', 'rewardThresholdPoints' => 'integer', 'rewardDiscountAmount' => 'integer', 'isActive' => 'boolean'];

    protected static function booted(): void
    {
        static::creating(fn (PointRewardSetting $setting) => $setting->pointRewardSettingId ??= (string) Str::uuid());
    }
}