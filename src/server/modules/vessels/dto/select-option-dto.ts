export interface SelectOptionDto<TValue extends number | string = number> {
  value: TValue;
  label: string;
}
