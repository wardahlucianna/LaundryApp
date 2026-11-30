<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class IncentivePeriodDetail extends Model
{
    protected $table = 'incentivePeriodDetails';
    protected $primaryKey = 'incentivePeriodDetailId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = ['incentivePeriodId', 'processStageId', 'amount', 'createBy', 'updateBy'];
    protected $casts = ['amount' => 'integer'];

    protected static function booted(): void
    {
        static::creating(function (IncentivePeriodDetail $detail) {
            $detail->incentivePeriodDetailId ??= (string) Str::uuid();
            $detail->createBy ??= auth()->id();
        });

        static::updating(function (IncentivePeriodDetail $detail) {
            $detail->updateBy = auth()->id();
        });

        static::created(function (IncentivePeriodDetail $detail) {
            $updatedAt = $detail->getUpdatedAtColumn();

            $detail->getConnection()
                ->table($detail->getTable())
                ->where($detail->getKeyName(), $detail->getKey())
                ->update([$updatedAt => null]);

            $detail->setAttribute($updatedAt, null);
            $detail->syncOriginal();
        });
    }

    public function period()
    {
        return $this->belongsTo(IncentivePeriod::class, 'incentivePeriodId', 'incentivePeriodId');
    }

    public function processStage()
    {
        return $this->belongsTo(ProcessStage::class, 'processStageId', 'processStageId');
    }
}