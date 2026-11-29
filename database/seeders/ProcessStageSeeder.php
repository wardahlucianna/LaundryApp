<?php

namespace Database\Seeders;

use App\Models\Master\ProcessStage;
use Illuminate\Database\Seeder;

class ProcessStageSeeder extends Seeder
{
    public function run(): void
    {
        $stages = [
            ['code' => 'SORTIR', 'name' => 'Sortir', 'description' => 'Memisahkan pakaian berdasarkan warna, bahan, dan jenis pencucian.'],
            ['code' => 'CUCI', 'name' => 'Pencucian', 'description' => 'Membersihkan pakaian sesuai jenis layanan.'],
            ['code' => 'KERING', 'name' => 'Pengeringan', 'description' => 'Mengeringkan pakaian setelah proses pencucian.'],
            ['code' => 'SETRIKA', 'name' => 'Setrika', 'description' => 'Menyetrika pakaian sesuai standar layanan.'],
            ['code' => 'PACKING', 'name' => 'Packing', 'description' => 'Melipat dan mengemas pakaian sebelum diserahkan.'],
        ];

        foreach ($stages as $stage) {
            ProcessStage::updateOrCreate(
                ['code' => $stage['code']],
                [...$stage, 'isActive' => true],
            );
        }

        $this->command?->info('Master tahapan proses berhasil disiapkan.');
    }
}
