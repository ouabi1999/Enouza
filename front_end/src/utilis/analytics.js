
// src/utils/analytics.js

/**
 * Enouza Analytics
 * Google Analytics 4 + Meta Pixel through Google Tag
 *
 * No separate Meta Pixel script or fbq calls.
 */

const META_PIXEL_ID = "974306721992814";

// ======================================================
// CORE TRACKING
// ======================================================

export const trackGAEvent = (eventName, parameters = {}) => {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") return;

  window.gtag("event", eventName, parameters);
};

const generateEventID = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/**
 * Send a Meta standard event through the connected Google Tag.
 *
 * eventID must match the event_id sent by Django CAPI
 * when the same event is also sent server-side.
 */
export const trackMetaEvent = (
  eventName,
  parameters = {},
  eventID = generateEventID()
) => {
  if (typeof window === "undefined") return eventID;
  if (typeof window.gtag !== "function") return eventID;

  window.gtag("event", eventName, {
    ...parameters,
    send_to: META_PIXEL_ID,
    eventID,
  });

  return eventID;
};

// ======================================================
// HELPERS
// ======================================================

const getProductName = (name) => {
  if (typeof name === "string") return name;

  if (name && typeof name === "object") {
    return name.en || name.es || name.ar || name.fr || "Luxury Lamp";
  }

  return "Luxury Lamp";
};

const getNumericPrice = (price) => {
  const value = Number(price);
  return Number.isFinite(value) && value >= 0 ? value : null;
};

const getNumericQuantity = (quantity = 1) => {
  const value = Number(quantity);
  return Number.isFinite(value) && value > 0 ? value : null;
};

const getItem = ({
  productId,
  name,
  price,
  quantity = 1,
  category,
  brand = "Enouza",
  variant,
}) => {
  const numericPrice = getNumericPrice(price);
  const numericQuantity = getNumericQuantity(quantity);

  if (productId == null || numericPrice === null || !numericQuantity) {
    return null;
  }

  return {
    item_id: String(productId),
    item_name: getProductName(name),
    ...(category ? { item_category: category } : {}),
    ...(brand ? { item_brand: brand } : {}),
    ...(variant ? { item_variant: String(variant) } : {}),
    price: numericPrice,
    quantity: numericQuantity,
  };
};

const getItems = (items = []) =>
  items.map((item) => getItem(item)).filter(Boolean);

const getTotalValue = (items = []) =>
  items.reduce((total, item) => total + item.price * item.quantity, 0);

const getMetaProductIds = (items = []) =>
  items.map((item) => String(item.item_id));

const getMetaContents = (items = []) =>
  items.map((item) => ({
    id: String(item.item_id),
    quantity: item.quantity,
    item_price: item.price,
  }));

// ======================================================
// ECOMMERCE EVENT HELPER
// ======================================================

const trackEcommerceEvent = ({
  gaEvent,
  metaEvent,
  items = [],
  currency = "USD",
  value,
  extraGA = {},
  extraMeta = {},
  eventID,
}) => {
  const validItems = getItems(items);

  if (!validItems.length) return;

  const totalValue =
    value !== undefined && Number.isFinite(Number(value))
      ? Number(value)
      : getTotalValue(validItems);

  // Google Analytics 4
  if (gaEvent) {
    trackGAEvent(gaEvent, {
      currency,
      value: totalValue,
      items: validItems,
      ...extraGA,
    });
  }

  // Meta through the connected Google Tag
  if (metaEvent) {
    trackMetaEvent(
      metaEvent,
      {
        content_ids: getMetaProductIds(validItems),
        contents: getMetaContents(validItems),
        content_type: "product",
        value: totalValue,
        currency,
        ...extraMeta,
      },
      eventID
    );
  }
};

// ======================================================
// 1. PRODUCT VIEW
// GA4: view_item
// Meta: ViewContent
// ======================================================

export const trackViewItem = ({
  productId,
  name,
  price,
  currency = "USD",
  category,
  variant,
  eventID,
}) => {
  const item = getItem({
    productId,
    name,
    price,
    quantity: 1,
    category,
    variant,
  });

  if (!item) return;

  trackEcommerceEvent({
    gaEvent: "view_item",
    metaEvent: "ViewContent",
    items: [{
      productId,
      name,
      price,
      quantity: 1,
      category,
      variant,
    }],
    currency,
    eventID,
    extraMeta: {
      content_name: item.item_name,
      ...(category ? { content_category: category } : {}),
    },
  });
};

// ======================================================
// 2. PRODUCT LIST VIEW
// GA4: view_item_list
// ======================================================

export const trackViewItemList = ({
  items,
  itemListId,
  itemListName,
  currency = "USD",
}) => {
  const validItems = getItems(items);

  if (!validItems.length) return;

  trackGAEvent("view_item_list", {
    item_list_id: itemListId,
    item_list_name: itemListName,
    currency,
    items: validItems,
  });
};

// ======================================================
// 3. PRODUCT SELECTED FROM A LIST
// GA4: select_item
// ======================================================

export const trackSelectItem = ({
  productId,
  name,
  price,
  category,
  currency = "USD",
  itemListId,
  itemListName,
}) => {
  const item = getItem({ productId, name, price, category });

  if (!item) return;

  trackGAEvent("select_item", {
    item_list_id: itemListId,
    item_list_name: itemListName,
    currency,
    items: [item],
  });
};

// ======================================================
// 4. ADD TO CART
// GA4: add_to_cart
// Meta: AddToCart
// ======================================================

export const trackAddToCart = ({
  productId,
  name,
  price,
  quantity = 1,
  currency = "USD",
  category,
  variant,
  eventID,
}) => {
  trackEcommerceEvent({
    gaEvent: "add_to_cart",
    metaEvent: "AddToCart",
    items: [{
      productId,
      name,
      price,
      quantity,
      category,
      variant,
    }],
    currency,
    eventID,
  });
};

// ======================================================
// 5. REMOVE FROM CART
// GA4: remove_from_cart
// ======================================================

export const trackRemoveFromCart = ({
  productId,
  name,
  price,
  quantity = 1,
  currency = "USD",
  category,
  variant,
}) => {
  trackEcommerceEvent({
    gaEvent: "remove_from_cart",
    items: [{
      productId,
      name,
      price,
      quantity,
      category,
      variant,
    }],
    currency,
  });
};

// ======================================================
// 6. VIEW CART
// GA4: view_cart
// ======================================================

export const trackViewCart = ({
  items,
  currency = "USD",
}) => {
  trackEcommerceEvent({
    gaEvent: "view_cart",
    items,
    currency,
  });
};

// ======================================================
// 7. BEGIN CHECKOUT
// GA4: begin_checkout
// Meta: InitiateCheckout
// ======================================================

export const trackBeginCheckout = ({
  items,
  currency = "USD",
  value,
  coupon,
  eventID,
}) => {
  trackEcommerceEvent({
    gaEvent: "begin_checkout",
    metaEvent: "InitiateCheckout",
    items,
    currency,
    value,
    eventID,
    extraGA: coupon ? { coupon } : {},
    extraMeta: {
      num_items: items?.reduce(
        (total, item) => total + (Number(item.quantity) || 0),
        0
      ),
    },
  });
};

// ======================================================
// 8. ADD SHIPPING INFORMATION
// GA4: add_shipping_info
// ======================================================

export const trackAddShippingInfo = ({
  items,
  currency = "USD",
  value,
  shippingTier,
  coupon,
}) => {
  trackEcommerceEvent({
    gaEvent: "add_shipping_info",
    items,
    currency,
    value,
    extraGA: {
      ...(shippingTier ? { shipping_tier: shippingTier } : {}),
      ...(coupon ? { coupon } : {}),
    },
  });
};

// ======================================================
// 9. ADD PAYMENT INFORMATION
// GA4: add_payment_info
// Meta: AddPaymentInfo
// ======================================================

export const trackAddPaymentInfo = ({
  items,
  currency = "USD",
  value,
  paymentType,
  coupon,
  eventID,
}) => {
  trackEcommerceEvent({
    gaEvent: "add_payment_info",
    metaEvent: "AddPaymentInfo",
    items,
    currency,
    value,
    eventID,
    extraGA: {
      ...(paymentType ? { payment_type: paymentType } : {}),
      ...(coupon ? { coupon } : {}),
    },
  });
};

// ======================================================
// 10. PURCHASE
// GA4: purchase
// Meta: Purchase
//
// IMPORTANT: Call only after the order is confirmed.
// Purchase eventID = transactionId.
// ======================================================

export const trackPurchase = ({
  transactionId,
  items,
  currency = "USD",
  value,
  tax = 0,
  shipping = 0,
  coupon,
}) => {
  if (!transactionId) return;

  const validItems = getItems(items);

  if (!validItems.length) return;

  const purchaseValue =
    value !== undefined
      ? Number(value)
      : getTotalValue(validItems);

  if (!Number.isFinite(purchaseValue) || purchaseValue < 0) return;

  const numericTax = Number(tax) || 0;
  const numericShipping = Number(shipping) || 0;

  // GA4 Purchase
  trackGAEvent("purchase", {
    transaction_id: String(transactionId),
    currency,
    value: purchaseValue,
    tax: numericTax,
    shipping: numericShipping,
    items: validItems,
    ...(coupon ? { coupon } : {}),
  });

  // Meta Purchase through Google Tag
  // Use the same transaction ID in Django CAPI.
  trackMetaEvent(
    "Purchase",
    {
      content_ids: getMetaProductIds(validItems),
      contents: getMetaContents(validItems),
      content_type: "product",
      value: purchaseValue,
      currency,
      num_items: validItems.reduce(
        (total, item) => total + item.quantity,
        0
      ),
    },
    String(transactionId)
  );
};

// ======================================================
// 11. REFUND
// GA4: refund
// ======================================================

export const trackRefund = ({
  transactionId,
  items,
  currency = "USD",
  value,
}) => {
  if (!transactionId) return;

  const validItems = getItems(items);

  trackGAEvent("refund", {
    transaction_id: String(transactionId),
    currency,
    ...(value !== undefined ? { value: Number(value) } : {}),
    ...(validItems.length ? { items: validItems } : {}),
  });
};

// ======================================================
// 12. SEARCH
// GA4: search
// Meta: Search
// ======================================================

export const trackSearch = ({
  searchTerm,
  currency = "USD",
  eventID,
}) => {
  if (!searchTerm || !String(searchTerm).trim()) return;

  const term = String(searchTerm).trim();

  trackGAEvent("search", {
    search_term: term,
  });

  trackMetaEvent(
    "Search",
    {
      search_string: term,
      content_type: "product",
      currency,
    },
    eventID
  );
};

// ======================================================
// 13. SIGN UP
// GA4: sign_up
// Meta: CompleteRegistration
// ======================================================

export const trackSignUp = (method = "email", eventID) => {
  trackGAEvent("sign_up", { method });

  trackMetaEvent(
    "CompleteRegistration",
    {
      content_name: "Account Registration",
      status: true,
    },
    eventID
  );
};

// ======================================================
// 14. LOGIN
// GA4: login
// ======================================================

export const trackLogin = (method = "email") => {
  trackGAEvent("login", { method });
};

// ======================================================
// 15. ADD TO WISHLIST
// GA4: add_to_wishlist
// Meta: AddToWishlist
// ======================================================

export const trackAddToWishlist = ({
  productId,
  name,
  price,
  currency = "USD",
  category,
  eventID,
}) => {
  trackEcommerceEvent({
    gaEvent: "add_to_wishlist",
    metaEvent: "AddToWishlist",
    items: [{
      productId,
      name,
      price,
      quantity: 1,
      category,
    }],
    currency,
    eventID,
  });
};

// ======================================================
// 16. APPLY COUPON
// Custom GA4 event
// ======================================================

export const trackApplyCoupon = ({
  coupon,
  value,
  currency = "USD",
}) => {
  if (!coupon) return;

  trackGAEvent("apply_coupon", {
    coupon,
    ...(value !== undefined ? { value: Number(value) } : {}),
    currency,
  });
};

// ======================================================
// 17. CONTACT
// GA4: contact
// Meta: Contact
// ======================================================

export const trackContact = (eventID) => {
  trackMetaEvent("Contact", {}, eventID);
  trackGAEvent("contact");
};

// ======================================================
// 18. SUBMIT LEAD
// GA4: generate_lead
// Meta: Lead
// ======================================================

export const trackLead = (
  { contentName = "Enouza Lead" } = {},
  eventID
) => {
  trackMetaEvent(
    "Lead",
    {
      content_name: contentName,
    },
    eventID
  );

  trackGAEvent("generate_lead", {
    currency: "USD",
  });
};

// ======================================================
// 19. SHARE
// GA4: share
// ======================================================

export const trackShare = ({
  method,
  contentType = "product",
  itemId,
}) => {
  trackGAEvent("share", {
    method,
    content_type: contentType,
    ...(itemId ? { item_id: String(itemId) } : {}),
  });
};

// ======================================================
// 20. CUSTOM EVENT
// ======================================================

export const trackCustomEvent = ({
  eventName,
  parameters = {},
  metaEventName,
  metaParameters = {},
  eventID,
}) => {
  if (!eventName && !metaEventName) return;

  if (eventName) {
    trackGAEvent(eventName, parameters);
  }

  if (metaEventName) {
    trackMetaEvent(metaEventName, metaParameters, eventID);
  }
};
