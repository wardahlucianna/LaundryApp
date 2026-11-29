<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Customer extends Model
{
    protected $table = 'customers';
    protected $primaryKey = 'customerId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = ['customerCode', 'name', 'phone', 'email', 'address', 'pointBalance', 'isActive', 'createBy', 'updateBy'];
    protected $casts = ['pointBalance' => 'integer', 'isActive' => 'boolean'];

    protected static function booted(): void
    {
        static::creating(function (Customer $customer) {
            $customer->customerId ??= (string) Str::uuid();
            $customer->createBy ??= auth()->id();
        });
        static::updating(function (Customer $customer) {
            $customer->updateBy = auth()->id();
        });
    }

    public function pointTransactions()
    {
        return $this->hasMany(CustomerPointTransaction::class, 'customerId', 'customerId');
    }

    public function rewards()
    {
        return $this->hasMany(CustomerReward::class, 'customerId', 'customerId');
    }
}