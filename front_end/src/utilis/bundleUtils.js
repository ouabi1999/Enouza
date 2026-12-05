export const calculateBundle = (
  selectedSkus = [],
  discountPercentage = 0,
  discountType = "additional_items"
) => {
  const discount = Math.min(
    100,
    Math.max(0, Number(discountPercentage) || 0)
  );

  const items = selectedSkus.map((sku, index) => {
    const originalPrice = getSkuPrice(sku);

    const applyDiscount =
      discountType === "all_items" || index > 0;

    const price = roundPrice(
      applyDiscount
        ? originalPrice * (1 - discount / 100)
        : originalPrice
    );

    return {
      selectedSku: sku,
      originalPrice,
      comparePrice: getSkuComparePrice(sku),
      price,
      quantity: 1,
      subtotal: price,
    };
  });

  const sum = (field) =>
    roundPrice(
      items.reduce((total, item) => total + item[field], 0)
    );

  const totalPrice = sum("price");
  const originalTotal = sum("originalPrice");
  const compareTotal = sum("comparePrice");

  return {
    items,
    totalPrice,
    originalTotal,
    compareTotal,
    extraSavings: roundPrice(originalTotal - totalPrice),
    totalSavings: roundPrice(compareTotal - totalPrice),

    savingsPercentage:
      compareTotal > 0
        ? Math.round(
            ((compareTotal - totalPrice) / compareTotal) * 100
          )
        : 0,
  };
};

export const roundPrice = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const getSkuPrice = (sku) =>
  Number(sku?.sellingPrice || 0);

export const getSkuComparePrice = (sku) =>
  Math.max(
    Number(sku?.comparePrice || 0),
    getSkuPrice(sku)
  );

export const getSkuImage = (sku) => {
  const attributes = Object.entries(sku?.attributes || {});

  const color = attributes.find(([key]) =>
    key.toLowerCase().includes("color")
  )?.[1];

  const imageAttribute = attributes
    .map(([, attr]) => attr)
    .find((attr) => attr?.image || attr?.sku_image);

  return (
    color?.image ||
    color?.sku_image ||
    sku?.image ||
    sku?.images?.[0] ||
    imageAttribute?.image ||
    imageAttribute?.sku_image ||
    ""
  );
};

export const getSkuLabel = (sku) =>
  Object.values(sku?.attributes || {})
    .map((attr) => attr?.definitionName || attr?.value)
    .filter(Boolean)
    .join(" · ");




  


export const validateBundleStock = (
  selectedSkus = [],
  cartItems = [],
  productId
) => {
  if (!Array.isArray(selectedSkus) || !selectedSkus.length) {
    return false;
  }

  const requested = new Map();

  for (const sku of selectedSkus) {
    if (!sku || !sku.sku_attr) {
      return false;
    }

    const key = String(sku.sku_attr);
    const stock = Number(sku.available_stock);

    if (!Number.isFinite(stock) || stock < 1) {
      return false;
    }

    const previous = requested.get(key);

    requested.set(key, {
      quantity: (previous?.quantity || 0) + 1,
      stock,
    });
  }

  for (const [skuKey, item] of requested) {
    const existingQuantity = cartItems
      .filter(
        (cartItem) =>
          String(cartItem.id) === String(productId) &&
          String(cartItem.selectedSku?.sku_attr) === skuKey
      )
      .reduce(
        (total, cartItem) =>
          total + Number(cartItem.quantity || 0),
        0
      );

    if (existingQuantity + item.quantity > item.stock) {
      console.warn("Bundle stock validation failed", {
        sku: skuKey,
        requested: item.quantity,
        existing: existingQuantity,
        available: item.stock,
      });

      return false;
    }
  }

  return true;
};