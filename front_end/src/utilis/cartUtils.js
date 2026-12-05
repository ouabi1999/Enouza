
export const roundPrice = (value) =>
  Math.round(
    (Number(value) + Number.EPSILON) * 100
  ) / 100;

/* ================= SKU IDENTIFICATION ================= */

const getSkuKey = (item) =>
  JSON.stringify([
    String(item.id),
    String(item.selectedSku?.sku_attr),
  ]);

/* ================= STOCK VALIDATION ================= */

export const canIncreaseCartItems = (
  cartItems = [],
  requestedItems = []
) => {
  if (
    !Array.isArray(requestedItems) ||
    !requestedItems.length
  ) {
    return false;
  }

  const requested = new Map();

  for (const item of requestedItems) {
    if (!item?.selectedSku?.sku_attr) {
      return false;
    }

    const key = getSkuKey(item);

    const stock = Number(
      item.selectedSku?.available_stock ?? 0
    );

    const quantity = Number(
      item.quantity ?? 1
    );

    if (
      !Number.isFinite(stock) ||
      stock < 1 ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return false;
    }

    const previous = requested.get(key);

    requested.set(key, {
      quantity:
        (previous?.quantity || 0) + quantity,

      stock: previous
        ? Math.min(previous.stock, stock)
        : stock,
    });
  }

  for (const [key, request] of requested) {
    const existingQuantity = cartItems
      .filter(
        (item) => getSkuKey(item) === key
      )
      .reduce(
        (total, item) =>
          total + Number(item.quantity || 0),
        0
      );

    if (
      existingQuantity + request.quantity >
      request.stock
    ) {
      return false;
    }
  }

  return true;
};

/* ================= GROUP CART ITEMS ================= */

export const groupCartItems = (
  cartItems = []
) => {
  const items = Array.isArray(cartItems)
    ? cartItems
    : [];

  const groups = [];

  const bundles = new Map();

  items.forEach((item, index) => {
    const entry = {
      ...item,

      cartIndex: index,
    };

    /* NORMAL PRODUCT */

    if (!item.bundleId) {
      groups.push({
        id: `single-${index}`,

        isBundle: false,

        items: [entry],
      });

      return;
    }

    /* BUNDLE PRODUCT */

    if (!bundles.has(item.bundleId)) {
      const group = {
        id: item.bundleId,

        isBundle: true,

        items: [],
      };

      bundles.set(item.bundleId, group);

      groups.push(group);
    }

    bundles
      .get(item.bundleId)
      .items.push(entry);
  });

  /* ================= CALCULATE GROUP TOTALS ================= */

  return groups.map((group) => {
    const quantity = group.items.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );

    const bundleQuantity = group.isBundle
      ? Math.min(
          ...group.items.map((item) =>
            Number(item.quantity || 0)
          )
        )
      : 0;

    const itemsPerBundle = group.isBundle
      ? group.items.length
      : 1;

    const subtotal = roundPrice(
      group.items.reduce(
        (total, item) =>
          total +
          Number(item.price || 0) *
            Number(item.quantity || 0),
        0
      )
    );

    const originalTotal = roundPrice(
      group.items.reduce(
        (total, item) =>
          total +
          Number(
            item.originalPrice ??
              item.price ??
              0
          ) *
            Number(item.quantity || 0),
        0
      )
    );

    const savings = group.isBundle
      ? roundPrice(
          Math.max(
            0,
            originalTotal - subtotal
          )
        )
      : 0;

    const bundleUnitPrice =
      group.isBundle && bundleQuantity > 0
        ? roundPrice(
            subtotal / bundleQuantity
          )
        : 0;

    const savingsPerBundle =
      group.isBundle && bundleQuantity > 0
        ? roundPrice(
            savings / bundleQuantity
          )
        : 0;

    /* CHECK ONE ADDITIONAL PRODUCT OR BUNDLE */

    const requestedItems = group.items.map(
      (item) => ({
        ...item,

        quantity: 1,
      })
    );

    const canIncrease =
      canIncreaseCartItems(
        items,
        requestedItems
      );

    const canDecrease = group.items.every(
      (item) =>
        Number(item.quantity || 0) > 1
    );

    return {
      ...group,

      quantity,

      bundleQuantity,

      itemsPerBundle,

      subtotal,

      originalTotal,

      savings,

      bundleUnitPrice,

      savingsPerBundle,

      canIncrease,

      canDecrease,
    };
  });
};

/* ================= COMPLETE CART TOTALS ================= */

export const getCartTotals = (
  cartItems = []
) => {
  const groups = groupCartItems(cartItems);

  const quantity = groups.reduce(
    (total, group) =>
      total + group.quantity,
    0
  );

  const subtotal = roundPrice(
    groups.reduce(
      (total, group) =>
        total + group.subtotal,
      0
    )
  );

  const bundleSavings = roundPrice(
    groups.reduce(
      (total, group) =>
        total +
        (group.isBundle
          ? group.savings
          : 0),
      0
    )
  );

  const originalSubtotal = roundPrice(
    subtotal + bundleSavings
  );

  const bundleCount = groups.reduce(
    (total, group) =>
      total +
      (group.isBundle
        ? group.bundleQuantity
        : 0),
    0
  );

  return {
    quantity,

    subtotal,

    originalSubtotal,

    bundleSavings,

    bundleCount,
  };
};
