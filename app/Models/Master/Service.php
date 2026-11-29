<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Service extends Model
{
    protected $table = 'services';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'serviceId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'serviceTypeId', 'unitId', 'name', 'hasMinimumOrder', 'minimumOrder', 'duration', 'durationUnit', 'isActive',
    ];

    protected $casts = [
        'hasMinimumOrder' => 'boolean',
        'minimumOrder' => 'decimal:2',
        'duration' => 'integer',
        'isActive' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (Service $service) {
            $service->serviceId ??= (string) Str::uuid();
            $service->createBy ??= auth()->id();
        });

        static::updating(function (Service $service) {
            $service->updateBy = auth()->id();
        });

        static::created(function (Service $service) {
            $updatedAt = $service->getUpdatedAtColumn();

            $service->getConnection()
                ->table($service->getTable())
                ->where($service->getKeyName(), $service->getKey())
                ->update([$updatedAt => null]);

            $service->setAttribute($updatedAt, null);
            $service->syncOriginal();
        });
    }

    public function serviceType()
    {
        return $this->belongsTo(ServiceType::class, 'serviceTypeId', 'serviceTypeId');
    }

    public function unit()
    {
        return $this->belongsTo(Unit::class, 'unitId', 'unitId');
    }

    public function outletPrices()
    {
        return $this->hasMany(ServiceOutletPrice::class, 'serviceId', 'serviceId');
    }

    public function processStages()
    {
        return $this->belongsToMany(
            ProcessStage::class,
            'serviceProcessStages',
            'serviceId',
            'processStageId',
            'serviceId',
            'processStageId'
        )->withPivot(['serviceProcessStageId', 'sequence'])->withTimestamps('createdAt', 'updatedAt');
    }
}
