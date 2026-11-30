<?php

use App\Http\Controllers\Api\Master\Access\PermissionController;
use App\Http\Controllers\Api\Master\Access\PermissionFeatureController;
use App\Http\Controllers\Api\Master\Access\PermissionGroupController;
use App\Http\Controllers\Api\Master\Access\RoleController;
use App\Http\Controllers\Api\Master\OutletController;
use App\Http\Controllers\Api\Master\CustomerController;
use App\Http\Controllers\Api\Master\PointRewardSettingController;
use App\Http\Controllers\Api\Master\IncentiveSchemeController;
use App\Http\Controllers\Api\Master\ProcessStageController;
use App\Http\Controllers\Api\Master\ServiceTypeController;
use App\Http\Controllers\Api\Master\ServiceController;
use App\Http\Controllers\Api\Master\ServiceOptionController;
use App\Http\Controllers\Api\Master\ServiceFormOptionsController;
use App\Http\Controllers\Api\Master\UnitController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:web')->group(function () {
    Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:ROLE_VIEW');
    Route::post('/customers', [CustomerController::class, 'store'])->middleware('permission:ROLE_MANAGE');
    Route::get('/customers/{customer}/points', [CustomerController::class, 'pointHistory'])->middleware('permission:ROLE_VIEW');
    Route::get('/customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:ROLE_VIEW');
    Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('permission:ROLE_MANAGE');
    Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->middleware('permission:ROLE_MANAGE');

    Route::get('/point-reward-settings', [PointRewardSettingController::class, 'show'])->middleware('permission:ROLE_VIEW');
    Route::put('/point-reward-settings', [PointRewardSettingController::class, 'update'])->middleware('permission:ROLE_MANAGE');
    Route::get('/incentive-schemes/options', [IncentiveSchemeController::class, 'options'])->middleware('permission:INCENTIVE_VIEW');
    Route::get('/incentive-schemes', [IncentiveSchemeController::class, 'index'])->middleware('permission:INCENTIVE_VIEW');
    Route::post('/incentive-schemes', [IncentiveSchemeController::class, 'store'])->middleware('permission:INCENTIVE_MANAGE');
    Route::get('/incentive-schemes/{incentiveScheme}', [IncentiveSchemeController::class, 'show'])->middleware('permission:INCENTIVE_VIEW');
    Route::put('/incentive-schemes/{incentiveScheme}', [IncentiveSchemeController::class, 'update'])->middleware('permission:INCENTIVE_MANAGE');
    Route::delete('/incentive-schemes/{incentiveScheme}/periods/{incentivePeriod}', [IncentiveSchemeController::class, 'destroyPeriod'])->middleware('permission:INCENTIVE_MANAGE');
    Route::delete('/incentive-schemes/{incentiveScheme}', [IncentiveSchemeController::class, 'destroy'])->middleware('permission:INCENTIVE_MANAGE');
    Route::get('/outlets/options', [OutletController::class, 'options'])->middleware('permission:ROLE_VIEW');
    Route::get('/outlets', [OutletController::class, 'index'])->middleware('permission:ROLE_VIEW');
    Route::post('/outlets', [OutletController::class, 'store'])->middleware('permission:ROLE_MANAGE');
    Route::get('/outlets/{outlet}', [OutletController::class, 'show'])->middleware('permission:ROLE_VIEW');
    Route::put('/outlets/{outlet}', [OutletController::class, 'update'])->middleware('permission:ROLE_MANAGE');
    Route::delete('/outlets/{outlet}', [OutletController::class, 'destroy'])->middleware('permission:ROLE_MANAGE');

    Route::get('/units/options', [UnitController::class, 'options'])->middleware('permission:UNIT_VIEW');
    Route::get('/units', [UnitController::class, 'index'])->middleware('permission:UNIT_VIEW');
    Route::post('/units', [UnitController::class, 'store'])->middleware('permission:UNIT_MANAGE');
    Route::get('/units/{unit}', [UnitController::class, 'show'])->middleware('permission:UNIT_VIEW');
    Route::put('/units/{unit}', [UnitController::class, 'update'])->middleware('permission:UNIT_MANAGE');
    Route::delete('/units/{unit}', [UnitController::class, 'destroy'])->middleware('permission:UNIT_MANAGE');

    Route::get('/process-stages/options', [ProcessStageController::class, 'options'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::get('/process-stages', [ProcessStageController::class, 'index'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::post('/process-stages', [ProcessStageController::class, 'store'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::get('/process-stages/{processStage}', [ProcessStageController::class, 'show'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::put('/process-stages/{processStage}', [ProcessStageController::class, 'update'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::delete('/process-stages/{processStage}', [ProcessStageController::class, 'destroy'])->middleware('permission:SERVICE_TYPE_MANAGE');

    Route::get('/services/form-options', ServiceFormOptionsController::class)->middleware(['permission:SERVICE_TYPE_VIEW', 'permission:UNIT_VIEW', 'permission:ROLE_VIEW']);
    Route::get('/services/incentive-options', [ServiceOptionController::class, 'incentiveOptions'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::get('/services', [ServiceController::class, 'index'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::post('/services', [ServiceController::class, 'store'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::get('/services/{service}', [ServiceController::class, 'show'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::put('/services/{service}', [ServiceController::class, 'update'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::delete('/services/{service}', [ServiceController::class, 'destroy'])->middleware('permission:SERVICE_TYPE_MANAGE');

    Route::get('/service-types/options', [ServiceTypeController::class, 'options'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::get('/service-types', [ServiceTypeController::class, 'index'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::post('/service-types', [ServiceTypeController::class, 'store'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::get('/service-types/{serviceType}', [ServiceTypeController::class, 'show'])->middleware('permission:SERVICE_TYPE_VIEW');
    Route::put('/service-types/{serviceType}', [ServiceTypeController::class, 'update'])->middleware('permission:SERVICE_TYPE_MANAGE');
    Route::delete('/service-types/{serviceType}', [ServiceTypeController::class, 'destroy'])->middleware('permission:SERVICE_TYPE_MANAGE');

    Route::get('/roles', [RoleController::class, 'index'])->middleware('permission:ROLE_VIEW');
    Route::post('/roles', [RoleController::class, 'store'])->middleware('permission:ROLE_MANAGE');
    Route::get('/roles/features/options', [RoleController::class, 'featureOptions'])->middleware('permission:ROLE_VIEW');
    Route::get('/roles/{role}', [RoleController::class, 'show'])->middleware('permission:ROLE_VIEW');
    Route::put('/roles/{role}', [RoleController::class, 'update'])->middleware('permission:ROLE_MANAGE');
    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->middleware('permission:ROLE_MANAGE');
    Route::put('/roles/{role}/features', [RoleController::class, 'syncFeatures'])->middleware('permission:ACCESS_MANAGE');

    Route::get('/permission-groups/options', [PermissionGroupController::class, 'options'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-groups/management', [PermissionGroupController::class, 'managementIndex'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-groups/management/paginated', [PermissionGroupController::class, 'managementPaginatedIndex'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-groups/{permissionGroup}/form', [PermissionGroupController::class, 'managementForm'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-groups', [PermissionGroupController::class, 'index'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-groups/{permissionGroup}', [PermissionGroupController::class, 'show'])->middleware('permission:FEATURE_VIEW');
    Route::post('/permission-groups', [PermissionGroupController::class, 'store'])->middleware('permission:FEATURE_CREATE');
    Route::put('/permission-groups/{permissionGroup}', [PermissionGroupController::class, 'update'])->middleware('permission:FEATURE_UPDATE');
    Route::delete('/permission-groups/{permissionGroup}', [PermissionGroupController::class, 'destroy'])->middleware('permission:FEATURE_DELETE');

    Route::get('/permission-features', [PermissionFeatureController::class, 'index'])->middleware('permission:FEATURE_VIEW');
    Route::get('/permission-features/{permissionFeature}', [PermissionFeatureController::class, 'show'])->middleware('permission:FEATURE_VIEW');
    Route::post('/permission-features', [PermissionFeatureController::class, 'store'])->middleware('permission:FEATURE_CREATE');
    Route::put('/permission-features/{permissionFeature}', [PermissionFeatureController::class, 'update'])->middleware('permission:FEATURE_UPDATE');
    Route::delete('/permission-features/{permissionFeature}', [PermissionFeatureController::class, 'destroy'])->middleware('permission:FEATURE_DELETE');

    Route::get('/permissions', [PermissionController::class, 'index'])->middleware('permission:FEATURE_VIEW');
    Route::post('/permissions', [PermissionController::class, 'store'])->middleware('permission:FEATURE_CREATE');
    Route::put('/permissions/{permission}', [PermissionController::class, 'update'])->middleware('permission:FEATURE_UPDATE');
    Route::delete('/permissions/{permission}', [PermissionController::class, 'destroy'])->middleware('permission:FEATURE_DELETE');
});
