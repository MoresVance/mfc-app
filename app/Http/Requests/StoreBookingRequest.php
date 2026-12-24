<?php

namespace App\Http\Requests;

use App\Models\Service;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_date' => ['required', 'date', 'after_or_equal:today'],
            'services' => ['required', 'array', 'min:1'],
            'services.*' => ['array'],
            'services.*.selected' => ['sometimes', 'boolean'],
            'services.*.quantity' => ['nullable', 'integer', 'min:0', 'max:99'],
            'contact_name' => ['required', 'string', 'max:255'],
            'contact_email' => ['required', 'email', 'max:255'],
            'contact_phone' => ['required', 'string', 'max:20'],
            'event_details' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            // Wrongly shaped input is already reported by the rules above.
            $services = collect($this->input('services', []))->filter(fn ($serviceData): bool => is_array($serviceData));

            $hasSelectedService = $services
                ->contains(fn (array $serviceData): bool => ! empty($serviceData['selected']));

            if (! $hasSelectedService) {
                $validator->errors()->add('services', 'Please select at least one service.');
            }

            $selectedIds = $services->filter(fn (array $serviceData): bool => ! empty($serviceData['selected']))->keys();
            $knownIds = Service::query()->where('is_active', true)->pluck('id');

            if ($selectedIds->diff($knownIds)->isNotEmpty()) {
                $validator->errors()->add('services', 'One of the selected services is no longer available.');
            }

            $services->each(function (array $serviceData, $serviceId) use ($validator): void {
                if (empty($serviceData['selected'])) {
                    return;
                }

                $quantity = (int) ($serviceData['quantity'] ?? 0);

                if ($quantity < 1 || $quantity > 99) {
                    $validator->errors()->add(
                        "services.$serviceId.quantity",
                        'Selected service quantity must be between 1 and 99.'
                    );
                }
            });
        });
    }
}