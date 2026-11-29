<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Unit extends Model
{
    protected $table = 'units';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'unitId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['name', 'symbol', 'isActive'];

    protected $casts = [
        'isActive' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (Unit $unit) {
            $unit->unitId ??= (string) Str::uuid();
            $unit->createBy ??= auth()->id();
        });

        static::updating(function (Unit $unit) {
            $unit->updateBy = auth()->id();
        });

        static::created(function (Unit $unit) {
            $updatedAt = $unit->getUpdatedAtColumn();

            $unit->getConnection()
                ->table($unit->getTable())
                ->where($unit->getKeyName(), $unit->getKey())
                ->update([$updatedAt => null]);

            $unit->setAttribute($updatedAt, null);
            $unit->syncOriginal();
        });
    }
}
