<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class IncentiveScheme extends Model
{
    protected $table = 'incentiveSchemes';
    protected $primaryKey = 'incentiveSchemeId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = ['serviceId', 'createBy', 'updateBy'];

    protected static function booted(): void
    {
        static::creating(function (IncentiveScheme $scheme) {
            $scheme->incentiveSchemeId ??= (string) Str::uuid();
            $scheme->createBy ??= auth()->id();
        });

        static::updating(function (IncentiveScheme $scheme) {
            $scheme->updateBy = auth()->id();
        });

        static::created(function (IncentiveScheme $scheme) {
            $updatedAt = $scheme->getUpdatedAtColumn();

            $scheme->getConnection()
                ->table($scheme->getTable())
                ->where($scheme->getKeyName(), $scheme->getKey())
                ->update([$updatedAt => null]);

            $scheme->setAttribute($updatedAt, null);
            $scheme->syncOriginal();
        });
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'serviceId', 'serviceId');
    }

    public function periods()
    {
        return $this->hasMany(IncentivePeriod::class, 'incentiveSchemeId', 'incentiveSchemeId');
    }
}