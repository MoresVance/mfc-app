<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const OLD = ['pending', 'approved', 'awaiting_payment', 'confirmed', 'cancelled'];

    public function up(): void
    {
        $this->allow([...self::OLD, 'rejected']);
    }

    public function down(): void
    {
        DB::table('bookings')->where('status', 'rejected')->update(['status' => 'cancelled']);

        $this->allow(self::OLD);
    }

    private function allow(array $statuses): void
    {
        // Postgres keeps the allowed values in a separate check rule, so swap that rule.
        if (DB::getDriverName() === 'pgsql') {
            $list = implode(', ', array_map(fn (string $status): string => "'{$status}'", $statuses));

            DB::statement('ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check');
            DB::statement("ALTER TABLE bookings ADD CONSTRAINT bookings_status_check CHECK (status IN ({$list}))");

            return;
        }

        Schema::table('bookings', function (Blueprint $table) use ($statuses): void {
            $table->enum('status', $statuses)->default('pending')->change();
        });
    }
};
