<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class IncentiveSchemeDetail extends Model
{
    protected $table = 'incentiveSchemeDetails';
    protected $primaryKey = 'incentiveSchemeDetailId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'incentiveSchemeId', 'serviceId', 'serviceTypeId', 'processStageId',
        'calculationUnit', 'amount', 'startDate', 'endDate', 'createBy', 'updateBy',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'startDate' => 'date:Y-m-d',
        'endDate' => 'date:Y-m-d',
    ];

    protected static function booted(): void
    {
        static::creating(fn (IncentiveSchemeDetail $detail) => $detail->incentiveSchemeDetailId ??= (string) Str::uuid());
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'serviceId', 'serviceId');
    }

    public function serviceType()
    {
        return $this->belongsTo(ServiceType::class, 'serviceTypeId', 'serviceTypeId');
    }

    public function processStage()
    {
        return $this->belongsTo(ProcessStage::class, 'processStageId', 'processStageId');
    }
}
