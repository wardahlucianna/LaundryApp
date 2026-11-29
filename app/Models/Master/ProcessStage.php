<?php

namespace App\Models\Master;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ProcessStage extends Model
{
    protected $table = 'processStages';
    const CREATED_AT = 'createdAt';
    const UPDATED_AT = 'updatedAt';
    protected $primaryKey = 'processStageId';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['code', 'name', 'description', 'isActive'];

    protected $casts = ['isActive' => 'boolean'];

    protected static function booted(): void
    {
        static::creating(function (ProcessStage $stage) {
            $stage->processStageId ??= (string) Str::uuid();
            $stage->createBy ??= auth()->id();
        });

        static::updating(function (ProcessStage $stage) {
            $stage->updateBy = auth()->id();
        });
    }

    public function services()
    {
        return $this->belongsToMany(
            Service::class,
            'serviceProcessStages',
            'processStageId',
            'serviceId',
            'processStageId',
            'serviceId'
        )->withPivot(['serviceProcessStageId', 'sequence'])->withTimestamps('createdAt', 'updatedAt');
    }
}
