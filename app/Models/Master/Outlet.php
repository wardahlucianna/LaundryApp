<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Outlet extends Model
{
    protected $table = 'outlets';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'outletId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'name', 'address', 'whatsapp',
        'isPrimary', 'isActive',
    ];

    protected $casts = [
        'isPrimary' => 'boolean',
        'isActive' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (Outlet $outlet) {
            $outlet->outletId ??= (string) Str::uuid();
            $outlet->createBy ??= auth()->id();
        });

        static::updating(function (Outlet $outlet) {
            $outlet->updateBy = auth()->id();
        });

        static::created(function (Outlet $outlet) {
            $updatedAt = $outlet->getUpdatedAtColumn();

            $outlet->getConnection()
                ->table($outlet->getTable())
                ->where($outlet->getKeyName(), $outlet->getKey())
                ->update([$updatedAt => null]);

            $outlet->setAttribute($updatedAt, null);
            $outlet->syncOriginal();
        });
    }
}
