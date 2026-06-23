import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Map country code to currency code and the specific Tier 10 price
const countryToPrice = {
  // Eurozone
  AT: { val: 9.99, cur: 'EUR' },
  BE: { val: 9.99, cur: 'EUR' },
  CY: { val: 9.99, cur: 'EUR' },
  EE: { val: 9.99, cur: 'EUR' },
  FI: { val: 9.99, cur: 'EUR' },
  FR: { val: 9.99, cur: 'EUR' },
  DE: { val: 9.99, cur: 'EUR' },
  GR: { val: 9.99, cur: 'EUR' },
  IE: { val: 9.99, cur: 'EUR' },
  IT: { val: 9.99, cur: 'EUR' },
  LV: { val: 9.99, cur: 'EUR' },
  LT: { val: 9.99, cur: 'EUR' },
  LU: { val: 9.99, cur: 'EUR' },
  MT: { val: 9.99, cur: 'EUR' },
  NL: { val: 9.99, cur: 'EUR' },
  PT: { val: 9.99, cur: 'EUR' },
  SK: { val: 9.99, cur: 'EUR' },
  SI: { val: 9.99, cur: 'EUR' },
  ES: { val: 9.99, cur: 'EUR' },
  HR: { val: 9.99, cur: 'EUR' },

  // Other major currencies
  US: { val: 9.99, cur: 'USD' },
  GB: { val: 9.99, cur: 'GBP' },
  CA: { val: 12.99, cur: 'CAD' },
  AU: { val: 14.99, cur: 'AUD' },
  JP: { val: 1500, cur: 'JPY' },
  CH: { val: 10.00, cur: 'CHF' },
  CN: { val: 68.00, cur: 'CNY' },
  KR: { val: 15000, cur: 'KRW' },
  TW: { val: 330, cur: 'TWD' },
  NZ: { val: 14.99, cur: 'NZD' },
  IN: { val: 899, cur: 'INR' },
  BR: { val: 49.90, cur: 'BRL' },
  MX: { val: 199.00, cur: 'MXN' },
  ZA: { val: 199.99, cur: 'ZAR' },
  SE: { val: 119.00, cur: 'SEK' },
  DK: { val: 79.00, cur: 'DKK' },
  NO: { val: 119.00, cur: 'NOK' },
  PL: { val: 49.99, cur: 'PLN' },
  TR: { val: 299.99, cur: 'TRY' },
  SG: { val: 14.98, cur: 'SGD' },
  HK: { val: 78.00, cur: 'HKD' },
  MY: { val: 49.90, cur: 'MYR' },
  PH: { val: 599.00, cur: 'PHP' },
  TH: { val: 349.00, cur: 'THB' },
  VN: { val: 249000, cur: 'VND' },
  ID: { val: 169000, cur: 'IDR' },
  IL: { val: 39.90, cur: 'ILS' },
  AE: { val: 39.99, cur: 'AED' },
  SA: { val: 39.99, cur: 'SAR' },
  CL: { val: 9900, cur: 'CLP' },
  CO: { val: 44900, cur: 'COP' },
  PE: { val: 39.90, cur: 'PEN' },
  CR: { val: 5900, cur: 'CRC' },
};

function formatPrice(value, currency, locale) {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(value);
  } catch (err) {
    return `${currency} ${value}`;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') || 'en';

  // Read headers
  const countryHeader = request.headers.get('x-vercel-ip-country');
  const mockCountry = searchParams.get('mockCountry');
  const country = (mockCountry || countryHeader || 'US').toUpperCase();

  const priceData = countryToPrice[country] || { val: 9.99, cur: 'USD' };
  const formatted = formatPrice(priceData.val, priceData.cur, lang);

  return NextResponse.json({
    country,
    currency: priceData.cur,
    price: formatted
  });
}
