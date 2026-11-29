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
        static::creating(fn (IncentivePeriod $period) => $period->incentivePeriodId ??= (string) Str::uuid());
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