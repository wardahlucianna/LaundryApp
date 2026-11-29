<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CustomerReward extends Model
{
    protected $table = 'customerRewards';
    protected $primaryKey = 'customerRewardId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $fillable = ['customerId', 'earnedFromTransactionId', 'redeemedInTransactionId', 'pointsCost', 'discountAmount', 'status', 'earnedAt', 'redeemedAt'];
    protected $casts = ['pointsCost' => 'integer', 'discountAmount' => 'integer', 'earnedAt' => 'datetime', 'redeemedAt' => 'datetime'];

    protected static function booted(): void
    {
        static::creating(fn (CustomerReward $reward) => $reward->customerRewardId ??= (string) Str::uuid());
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class, 'customerId', 'customerId');
    }
}