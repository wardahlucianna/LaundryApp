<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CustomerPointTransaction extends Model
{
    protected $table = 'customerPointTransactions';
    protected $primaryKey = 'customerPointTransactionId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = null;
    protected $fillable = ['customerId', 'transactionId', 'type', 'points', 'balanceAfter', 'description', 'createBy'];
    protected $casts = ['points' => 'integer', 'balanceAfter' => 'integer'];

    protected static function booted(): void
    {
        static::creating(fn (CustomerPointTransaction $entry) => $entry->customerPointTransactionId ??= (string) Str::uuid());
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class, 'customerId', 'customerId');
    }
}