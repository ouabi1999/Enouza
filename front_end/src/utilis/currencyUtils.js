// Single source of truth — only currencies you actually support.
// `locale` here is only a fallback; UI language wins when passed.
// Single source of truth for currencies.
export const CURRENCY_CONFIG = {
  USD: { name: "US Dollar",          locale: "en-US", symbol: "$",   digits: 2 },
  EUR: { name: "Euro",               locale: "de-DE", symbol: "€",   digits: 2 },
  GBP: { name: "British Pound",      locale: "en-GB", symbol: "£",   digits: 2 },
  CAD: { name: "Canadian Dollar",    locale: "en-CA", symbol: "C$",  digits: 2 },
  AUD: { name: "Australian Dollar",  locale: "en-AU", symbol: "A$",  digits: 2 },
  NZD: { name: "New Zealand Dollar", locale: "en-NZ", symbol: "NZ$", digits: 2 },
  CHF: { name: "Swiss Franc",        locale: "de-CH", symbol: "CHF", digits: 2 },
  SEK: { name: "Swedish Krona",      locale: "sv-SE", symbol: "kr",  digits: 2 },
  NOK: { name: "Norwegian Krone",    locale: "nb-NO", symbol: "kr",  digits: 2 },
  DKK: { name: "Danish Krone",       locale: "da-DK", symbol: "kr",  digits: 2 },
  PLN: { name: "Polish Zloty",       locale: "pl-PL", symbol: "zł",  digits: 2 },
  AED: { name: "UAE Dirham",         locale: "ar-AE", symbol: "د.إ", digits: 2 },
  SAR: { name: "Saudi Riyal",        locale: "ar-SA", symbol: "﷼",   digits: 2 },
  QAR: { name: "Qatari Riyal",       locale: "ar-QA", symbol: "ر.ق", digits: 2 },
  MAD: { name: "Moroccan Dirham",    locale: "ar-MA", symbol: "د.م.",digits: 2 },
};

// Currency codes as an array (for iteration when object order matters)
export const CURRENCY_CODES = Object.keys(CURRENCY_CONFIG);

/**
 * Convert a USD base price to the target currency.
 * Returns { amount, currency } — never silently mislabels.
 */
export const convertPrice = (usdPrice, currency, rates) => {
  const price = Number(usdPrice);
  if (!Number.isFinite(price) || usdPrice === "" || usdPrice === null) {
    return { amount: 0, currency: "USD" };
  }

  if (currency === "USD") return { amount: price, currency: "USD" };

  const rate = rates?.[currency];
  if (!Number.isFinite(rate) || rate <= 0) {
    console.warn(`Missing/invalid rate for ${currency}; showing USD`);
    return { amount: price, currency: "USD" };
  }

  return { amount: price * rate, currency };
};

/**
 * Format a USD base price as a localized currency string.
 * @param usdPrice  amount in USD
 * @param currency  target currency code (must exist in CURRENCY_CONFIG)
 * @param rates     exchange rates keyed by currency code
 * @param uiLang    active UI language (e.g. "ar", "en", "fr") — drives number formatting
 */
export const formatPrice = (usdPrice, currency, rates, uiLang = "en") => {
  const { amount, currency: finalCurrency } = convertPrice(usdPrice, currency, rates);

  // If conversion failed, format as USD in the UI language.
  const config = CURRENCY_CONFIG[finalCurrency];
  const locale = uiLang || config?.locale || "en-US";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: finalCurrency,
    // ⚠️ Do NOT hard-code min/max digits — Intl respects ISO 4217:
    //    JPY → 0, KWD → 3, USD/EUR → 2
  }).format(amount);
};