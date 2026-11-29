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

    protected $fillable = ['name', 'description', 'isActive', 'createBy', 'updateBy'];
    protected $casts = ['isActive' => 'boolean'];

    protected static function booted(): void
    {
        static::creating(fn (IncentiveScheme $scheme) => $scheme->incentiveSchemeId ??= (string) Str::uuid());
    }

    public function details()
    {
        return $this->hasMany(IncentiveSchemeDetail::class, 'incentiveSchemeId', 'incentiveSchemeId');
    }
}
