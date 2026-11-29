<?php

namespace App\\Models\\Master;

use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Support\\Str;

class ServiceOutletPrice extends Model
{
    protected $table = 'serviceOutletPrices';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'serviceOutletPriceId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['serviceId', 'outletId', 'price'];

    protected $casts = ['price' => 'decimal:2'];

    protected static function booted(): void
    {
        static::creating(fn (ServiceOutletPrice $price) => $price->serviceOutletPriceId ??= (string) Str::uuid());
    }

    public function outlet()
    {
        return $this->belongsTo(Outlet::class, 'outletId', 'outletId');
    }
}
