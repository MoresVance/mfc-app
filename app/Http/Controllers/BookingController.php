<?php

namespace App\Http\Controllers;

use App\Models\AvailabilityOverride;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Requests\UploadPaymentProofRequest;
use App\Models\Booking;
use App\Models\PaymentProof;
use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BookingController extends Controller
{
    public function create(Request $request): View
    {
        $serviceModels = Service::query()
            ->where('is_active', true)
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        $fullyBookedDates = AvailabilityOverride::query()
            ->where('is_fully_booked', true)
            ->whereDate('date', '>=', Carbon::today()->toDateString())
            ->orderBy('date')
            ->pluck('date')
            ->map(fn ($date): string => Carbon::parse($date)->toDateString())
            ->values()
            ->all();

        $preselectedServiceIds = collect();

        if ($request->filled('service_id')) {
            $preselectedServiceIds->push((int) $request->input('service_id'));
        }

        if ($request->filled('service')) {
            $serviceQuery = trim((string) $request->input('service'));

            $matchedService = $serviceModels->first(function (Service $service) use ($serviceQuery): bool {
                return str_contains(mb_strtolower($service->name), mb_strtolower($serviceQuery));
            });

            if ($matchedService) {
                $preselectedServiceIds->push((int) $matchedService->id);
            }
        }

        collect($request->input('services', []))
            ->map(fn ($serviceId): int => (int) $serviceId)
            ->filter(fn (int $serviceId): bool => $serviceId > 0)
            ->each(fn (int $serviceId) => $preselectedServiceIds->push($serviceId));

        $preselectedServiceIds = $preselectedServiceIds
            ->unique()
            ->filter(fn (int $serviceId): bool => $serviceModels->contains('id', $serviceId))
            ->values()
            ->all();

        $preselectedEventDate = null;

        if ($request->filled('event_date')) {
            try {
                $candidateDate = Carbon::createFromFormat('Y-m-d', (string) $request->input('event_date'))->toDateString();

                if ($candidateDate >= Carbon::today()->toDateString()) {
                    $preselectedEventDate = $candidateDate;
                }
            } catch (\Throwable) {
                $preselectedEventDate = null;
            }
        }

        $services = $serviceModels
            ->map(function (Service $service): array {
                return [
                    'id' => $service->id,
                    'name' => $service->name,
                    'price' => (int) $service->price,
                    'priceLabel' => (int) $service->price === 0
                        ? 'Custom quote'
                        : '₱' . number_format($service->price),
                    'emoji' => $service->emoji,
                    'category' => $service->category,
                ];
            })
            ->values();

        $categories = $serviceModels
            ->pluck('category')
            ->filter()
            ->unique()
            ->values()
            ->map(fn (string $category): array => [
                'value' => $category,
                'label' => ucwords(str_replace(['_', '-'], ' ', $category)),
            ])
            ->all();

        return view('booking.create', [
            'today' => Carbon::today()->toDateString(),
            'services' => $services,
            'categories' => $categories,
            'preselectedServiceIds' => $preselectedServiceIds,
            'preselectedEventDate' => $preselectedEventDate,
            'fullyBookedDates' => $fullyBookedDates,
        ]);
    }

    public function store(StoreBookingRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request): void {
            $booking = Booking::create([
                'user_id' => $request->user()->id,
                'event_date' => $request->date('event_date')->toDateString(),
                'event_details' => $request->input('event_details'),
                'contact_name' => $request->input('contact_name'),
                'contact_email' => $request->input('contact_email'),
                'contact_phone' => $request->input('contact_phone'),
                'status' => Booking::STATUS_PENDING,
            ]);

            $selectedServiceIds = collect($request->input('services', []))
                ->filter(fn (array $serviceData): bool => (bool) ($serviceData['selected'] ?? false))
                ->keys()
                ->map(fn ($serviceId): int => (int) $serviceId)
                ->all();

            $services = Service::query()->whereIn('id', $selectedServiceIds)->get()->keyBy('id');

            foreach ($request->input('services', []) as $serviceId => $serviceData) {
                if (empty($serviceData['selected'])) {
                    continue;
                }

                $service = $services->get((int) $serviceId);

                if (! $service) {
                    continue;
                }

                $booking->services()->attach($service->id, [
                    'quantity' => (int) ($serviceData['quantity'] ?? 1),
                    'unit_price' => (int) $service->price,
                ]);
            }
        });

        return redirect()->route('bookings.index')->with('booking_success', true);
    }

    public function index(Request $request): View
    {
        $bookings = $request->user()
            ->bookings()
            ->with(['services', 'paymentProof'])
            ->latest()
            ->latest('id')
            ->paginate(10);

        return view('booking.index', [
            'bookings' => $bookings,
        ]);
    }

    public function show(Booking $booking): View
    {
        abort_unless($booking->user_id === auth()->id(), 403);

        $booking->load(['user', 'services', 'paymentProof']);

        return view('booking.show', [
            'booking' => $booking,
        ]);
    }

    public function uploadPayment(UploadPaymentProofRequest $request, Booking $booking): RedirectResponse
    {
        abort_unless($booking->user_id === auth()->id(), 403);

        if (! $booking->acceptsPaymentProof()) {
            return back()->withErrors([
                'payment_file' => 'This booking is ' . $booking->status . ', so it does not accept a payment proof.',
            ]);
        }

        $oldPath = $booking->paymentProof?->file_path;
        $path = $request->file('payment_file')->store('payment_proofs', PaymentProof::DISK);

        abort_if($path === false, 500, 'The file could not be saved.');

        DB::transaction(function () use ($booking, $path): void {
            PaymentProof::updateOrCreate(
                ['booking_id' => $booking->id],
                [
                    'file_path' => $path,
                    'uploaded_at' => now(),
                    'verified_at' => null,
                ]
            );

            $booking->update(['status' => Booking::STATUS_AWAITING_PAYMENT]);
        });

        if ($oldPath) {
            Storage::disk(PaymentProof::DISK)->delete($oldPath);
        }

        return back()->with('success', 'Payment proof uploaded successfully.');
    }

    public function paymentProof(Request $request, Booking $booking): StreamedResponse
    {
        abort_unless($booking->user_id === $request->user()->id || $request->user()->isAdmin(), 403);

        $path = $booking->paymentProof?->file_path;

        abort_unless($path && Storage::disk(PaymentProof::DISK)->exists($path), 404);

        return Storage::disk(PaymentProof::DISK)->response($path, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
