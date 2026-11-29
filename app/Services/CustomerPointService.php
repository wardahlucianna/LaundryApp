<?php

namespace App\Services;

use App\Models\Master\Customer;
use App\Models\Master\CustomerPointTransaction;
use App\Models\Master\CustomerReward;
use App\Models\Master\PointRewardSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CustomerPointService
{
    /**
     * Call once after a transaction is created.
     * A transaction that redeems a reward does not earn new points.
     */
    public function processTransaction(
        Customer $customer,
        string $transactionId,
        int $eligibleAmount,
        bool $usedPointsOrReward = false,
    ): array {
        return DB::transaction(function () use ($customer, $transactionId, $eligibleAmount, $usedPointsOrReward) {
            $lockedCustomer = Customer::query()->lockForUpdate()->findOrFail($customer->customerId);

            // Protect the balance from duplicate processing/retries for the same transaction.
            if (CustomerPointTransaction::query()
                ->where('transactionId', $transactionId)
                ->whereIn('type', ['earn', 'reward'])
                ->exists()) {
                return [
                    'pointsEarned' => 0,
                    'rewardIssued' => false,
                    'pointBalance' => (int) $lockedCustomer->pointBalance,
                    'alreadyProcessed' => true,
                ];
            }

            $setting = PointRewardSetting::query()->where('isActive', true)->first();

            if (!$setting || $usedPointsOrReward || $eligibleAmount <= 0) {
                return [
                    'pointsEarned' => 0,
                    'rewardIssued' => false,
                    'pointBalance' => (int) $lockedCustomer->pointBalance,
                ];
            }

            $earned = intdiv($eligibleAmount, max(1, $setting->earningAmount)) * $setting->pointsAwarded;
            if ($earned > 0) {
                $lockedCustomer->pointBalance += $earned;
                $lockedCustomer->save();

                CustomerPointTransaction::create([
                    'customerId' => $lockedCustomer->customerId,
                    'transactionId' => $transactionId,
                    'type' => 'earn',
                    'points' => $earned,
                    'balanceAfter' => $lockedCustomer->pointBalance,
                    'description' => 'Poin dari transaksi',
                    'createBy' => auth()->id(),
                ]);
            }

            $rewardIssued = false;
            if ($lockedCustomer->pointBalance >= $setting->rewardThresholdPoints) {
                $lockedCustomer->pointBalance -= $setting->rewardThresholdPoints;
                $lockedCustomer->save();

                CustomerReward::create([
                    'customerId' => $lockedCustomer->customerId,
                    'earnedFromTransactionId' => $transactionId,
                    'pointsCost' => $setting->rewardThresholdPoints,
                    'discountAmount' => $setting->rewardDiscountAmount,
                    'status' => 'available',
                    'earnedAt' => now(),
                ]);

                CustomerPointTransaction::create([
                    'customerId' => $lockedCustomer->customerId,
                    'transactionId' => $transactionId,
                    'type' => 'reward',
                    'points' => -$setting->rewardThresholdPoints,
                    'balanceAfter' => $lockedCustomer->pointBalance,
                    'description' => 'Penukaran poin otomatis menjadi reward',
                    'createBy' => auth()->id(),
                ]);
                $rewardIssued = true;
            }

            return [
                'pointsEarned' => $earned,
                'rewardIssued' => $rewardIssued,
                'pointBalance' => (int) $lockedCustomer->pointBalance,
            ];
        });
    }

    public function redeemReward(Customer $customer, string $rewardId, string $transactionId): CustomerReward
    {
        return DB::transaction(function () use ($customer, $rewardId, $transactionId) {
            $reward = CustomerReward::query()
                ->where('customerId', $customer->customerId)
                ->where('customerRewardId', $rewardId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($reward->status !== 'available') {
                throw ValidationException::withMessages(['reward' => ['Reward ini sudah digunakan atau tidak tersedia.']]);
            }

            $reward->update([
                'status' => 'redeemed',
                'redeemedInTransactionId' => $transactionId,
                'redeemedAt' => now(),
            ]);

            return $reward->fresh();
        });
    }
}