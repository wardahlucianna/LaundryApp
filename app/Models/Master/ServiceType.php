<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ServiceType extends Model
{
    protected $table = 'serviceTypes';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'serviceTypeId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['name', 'icon', 'isActive'];

    protected $casts = [
        'isActive' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (ServiceType $serviceType) {
            $serviceType->serviceTypeId ??= (string) Str::uuid();
            $serviceType->createBy ??= auth()->id();
        });

        static::updating(function (ServiceType $serviceType) {
            $serviceType->updateBy = auth()->id();
        });

        static::created(function (ServiceType $serviceType) {
            $updatedAt = $serviceType->getUpdatedAtColumn();

            $serviceType->getConnection()
                ->table($serviceType->getTable())
                ->where($serviceType->getKeyName(), $serviceType->getKey())
                ->update([$updatedAt => null]);

            $serviceType->setAttribute($updatedAt, null);
            $serviceType->syncOriginal();
        });
    }
}
