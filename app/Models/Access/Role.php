<?php

namespace App\Models\Access;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Role extends Model
{
    protected $table = 'roles';
    protected $primaryKey = 'roleId';
    public $incrementing = false;
    protected $keyType = 'string';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';

    protected $fillable = ['name', 'isActive'];
    protected $casts = ['isActive' => 'boolean'];

    protected static function booted(): void
    {
        static::creating(function (Role $role) {
            $role->roleId ??= (string) Str::uuid();
            $role->createBy ??= auth()->id();
        });

        static::updating(function (Role $role) {
            $role->updateBy = auth()->id();
        });
    }

    public function features()
    {
        return $this->belongsToMany(PermissionFeature::class, 'roleFeatures', 'roleId', 'featureId', 'roleId', 'featureId')
            ->withPivot('roleFeatureId');
    }

    public function users()
    {
        return $this->hasMany(User::class, 'roleId', 'roleId');
    }
}
