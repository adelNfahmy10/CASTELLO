export interface ShippingOption {
  value: string;
  label: string;
  fee: number;
}

export const SHIPPING_OPTIONS: ShippingOption[] = [
  {
    value: 'Cairo',
    label: 'Cairo',
    fee: 100,
  },
  {
    value: 'Giza',
    label: 'Giza',
    fee: 100,
  },
];

export const DEFAULT_SHIPPING_FEE = 100;
