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

        static::created(function (ProcessStage $stage) {
            $updatedAt = $stage->getUpdatedAtColumn();

            $stage->getConnection()
                ->table($stage->getTable())
                ->where($stage->getKeyName(), $stage->getKey())
                ->update([$updatedAt => null]);

            $stage->setAttribute($updatedAt, null);
            $stage->syncOriginal();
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
