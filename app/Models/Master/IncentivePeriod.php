<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class IncentivePeriod extends Model
{
    protected $table = 'incentivePeriods';
    protected $primaryKey = 'incentivePeriodId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = ['incentiveSchemeId', 'startDate', 'endDate', 'createBy', 'updateBy'];
    protected $casts = ['startDate' => 'date:Y-m-d', 'endDate' => 'date:Y-m-d'];

    protected static function booted(): void
    {
        static::creating(function (IncentivePeriod $period) {
            $period->incentivePeriodId ??= (string) Str::uuid();
            $period->createBy ??= auth()->id();
        });

        static::updating(function (IncentivePeriod $period) {
            $period->updateBy = auth()->id();
        });

        static::created(function (IncentivePeriod $period) {
            $updatedAt = $period->getUpdatedAtColumn();

            $period->getConnection()
                ->table($period->getTable())
                ->where($period->getKeyName(), $period->getKey())
                ->update([$updatedAt => null]);

            $period->setAttribute($updatedAt, null);
            $period->syncOriginal();
        });
    }

    public function scheme()
    {
        return $this->belongsTo(IncentiveScheme::class, 'incentiveSchemeId', 'incentiveSchemeId');
    }

    public function details()
    {
        return $this->hasMany(IncentivePeriodDetail::class, 'incentivePeriodId', 'incentivePeriodId');
    }
}