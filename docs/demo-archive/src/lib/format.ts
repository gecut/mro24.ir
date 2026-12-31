const persianNumberFormatter = new Intl.NumberFormat('fa-IR')

/**
 * تبدیل جداکننده هزارگان فارسی (٬) و اپاستروف احتمالی به ویرگول (,)
 */
export function formatSeparatedNumber(value: number | string): string {
  const formatted =
    typeof value === 'number' ? persianNumberFormatter.format(value) : value

  return formatted
    .replaceAll('٬', ',')
    .replaceAll("'", ',')
    .replaceAll('’', ',')
}

export function formatNumber(value: number): string {
  return formatSeparatedNumber(value)
}

export function formatPrice(amountInToman: number): string {
  return `${formatSeparatedNumber(amountInToman)} تومان`
}

export function formatTwoDigits(value: number): string {
  return formatNumber(value).padStart(2, '۰')
}
