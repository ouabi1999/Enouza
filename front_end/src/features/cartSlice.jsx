
import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import ApiInstance from "../../common/baseUrl"

import {
  roundPrice,
  canIncreaseCartItems,
  groupCartItems,
} from "../utilis/cartUtils";

import {
  calculateBundle,
} from "../utilis/bundleUtils";

/* ============================================================
   LOCAL STORAGE
============================================================ */

const getSavedCart = () => {
  try {
    const items = JSON.parse(
      localStorage.getItem("cartItems")
    );

    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

const saveCart = (items) => {
  try {
    localStorage.setItem(
      "cartItems",
      JSON.stringify(items)
    );
  } catch (error) {
    console.error("Cart persistence failed", error);
  }
};

/* ============================================================
   QUANTITY UPDATE
============================================================ */

const updateItemQuantity = (item, quantity) => {
  item.quantity = quantity;

  item.subtotal = roundPrice(
    Number(item.price) * quantity
  );
};

/* ============================================================
   PRODUCT VALIDATION
============================================================ */

const isValidCartItem = (item) => {
  if (
    !item ||
    item.id == null ||
    !item.selectedSku?.sku_attr ||
    item.price == null
  ) {
    return false;
  }

  const price = Number(item.price);
  const quantity = Number(item.quantity ?? 1);

  return (
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isInteger(quantity) &&
    quantity > 0
  );
};

/* ============================================================
   SHIPPING SIGNATURE
============================================================ */

const getShippingSignature = (item) =>
  JSON.stringify([
    item.available_shipping?.methodId ?? null,
    item.available_shipping?.methodName ?? null,
    item.available_shipping?.country ?? null,
    Number(item.available_shipping?.cost ?? 0),
  ]);

/* ============================================================
   NORMAL PRODUCT SIGNATURE
============================================================ */

const getProductSignature = (item) =>
  JSON.stringify([
    String(item.id),
    String(item.selectedSku?.sku_attr),
    Number(item.price),
    getShippingSignature(item),
  ]);

/* ============================================================
   BUNDLE SIGNATURE
============================================================ */

const getBundleSignature = (items) =>
  JSON.stringify(
    items
      .map((item) =>
        JSON.stringify([
          String(item.id),
          String(item.bundleOfferId),
          String(item.selectedSku?.sku_attr),
          Number(item.price),
          Number(item.originalPrice ?? item.price),
          getShippingSignature(item),
        ])
      )
      .sort()
  );

/* ============================================================
   GET AFFECTED ITEMS
============================================================ */

const getAffectedItems = (cartItems, item) => {
  if (!item) return [];

  if (item.bundleId) {
    return cartItems.filter(
      (cartItem) =>
        cartItem.bundleId === item.bundleId
    );
  }

  return [item];
};

/* ============================================================
   REFRESH SKU STOCK
============================================================ */

const refreshSkuStock = (cartItems, incomingItems) => {
  incomingItems.forEach((incomingItem) => {
    const stock = Number(
      incomingItem.selectedSku?.available_stock
    );

    if (
      !Number.isFinite(stock) ||
      stock < 0
    ) {
      return;
    }

    cartItems.forEach((cartItem) => {
      const isSameSku =
        String(cartItem.id) ===
          String(incomingItem.id) &&
        String(cartItem.selectedSku?.sku_attr) ===
          String(incomingItem.selectedSku?.sku_attr);

      if (isSameSku) {
        cartItem.selectedSku = {
          ...cartItem.selectedSku,
          available_stock: stock,
        };
      }
    });
  });
};

/* ============================================================
   CART SYNCHRONIZATION HELPERS
============================================================ */

const getSkuKey = (productId, skuAttr) =>
  `${String(productId)}::${String(skuAttr)}`;

const markUnavailable = (item, reason) => {
  item.cartUnavailable = true;
  item.unavailableReason = reason;
};

const markAvailable = (item) => {
  item.cartUnavailable = false;
  delete item.unavailableReason;
};

/* ============================================================
   APPLY SERVER SKU DATA
============================================================ */

const applyServerSku = (cartItem, serverItem) => {
  if (!serverItem?.found || !serverItem?.sku) {
    markUnavailable(cartItem, "variant_not_found");
    return false;
  }

  const currentSku = serverItem.sku;

  const sellingPrice = Number(currentSku.sellingPrice);
  const comparePrice = Number(currentSku.comparePrice);

  if (
    !Number.isFinite(sellingPrice) ||
    sellingPrice < 0 ||
    !Number.isFinite(comparePrice) ||
    comparePrice < 0
  ) {
    markUnavailable(cartItem, "invalid_server_price");
    return false;
  }

  cartItem.selectedSku = {
    ...cartItem.selectedSku,
    ...currentSku,
  };

  cartItem.price = roundPrice(sellingPrice);

  cartItem.comparePrice = roundPrice(
    Math.max(comparePrice, sellingPrice)
  );

  if (serverItem.name) {
    cartItem.name = serverItem.name;
  }

  cartItem.subtotal = roundPrice(
    cartItem.price * Number(cartItem.quantity || 1)
  );

  if (serverItem.available !== true) {
    markUnavailable(cartItem, "out_of_stock");
  } else {
    markAvailable(cartItem);
  }

  return true;
};

/* ============================================================
   RECALCULATE BUNDLE FROM CURRENT SERVER PRICES
============================================================ */

const synchronizeBundle = (
  bundleItems,
  serverItemsMap
) => {
  if (!bundleItems.length) return;

  const sortedItems = [...bundleItems].sort(
    (a, b) =>
      Number(a.bundlePosition ?? 0) -
      Number(b.bundlePosition ?? 0)
  );

  const firstItem = sortedItems[0];

  const serverItem = serverItemsMap.get(
    getSkuKey(
      firstItem.id,
      firstItem.selectedSku?.sku_attr
    )
  );

  const bundleOffers = serverItem?.bundle_offers;

  const offer = Array.isArray(bundleOffers?.offers)
    ? bundleOffers.offers.find(
        (item) =>
          String(item.id) ===
          String(firstItem.bundleOfferId)
      )
    : null;

  if (
    bundleOffers?.enabled !== true ||
    !offer ||
    !["all_items", "additional_items"].includes(
      offer.discount_type
    )
  ) {
    sortedItems.forEach((item) => {
      markUnavailable(item, "bundle_offer_unavailable");
    });

    return;
  }

  const discount = Number(offer.discount_percentage);

  if (
    !Number.isFinite(discount) ||
    discount <= 0 ||
    discount > 100
  ) {
    sortedItems.forEach((item) => {
      markUnavailable(item, "invalid_bundle_offer");
    });

    return;
  }

  const allSkusFound = sortedItems.every((item) => {
    const result = serverItemsMap.get(
      getSkuKey(
        item.id,
        item.selectedSku?.sku_attr
      )
    );

    return Boolean(
      result?.found &&
      result?.sku
    );
  });

  if (!allSkusFound) {
    sortedItems.forEach((item) => {
      markUnavailable(item, "variant_not_found");
    });

    return;
  }

  /*
    Use the existing bundle calculation logic.
    Do not duplicate discount calculations here.
  */

  const calculation = calculateBundle(
    sortedItems.map((item) => item.selectedSku),
    discount,
    offer.discount_type
  );

  sortedItems.forEach((item, index) => {
    const calculatedItem = calculation.items[index];

    const serverResult = serverItemsMap.get(
      getSkuKey(
        item.id,
        item.selectedSku?.sku_attr
      )
    );

    const quantity = Number(item.quantity || 1);

    item.selectedSku = {
      ...item.selectedSku,
      ...serverResult.sku,
    };

    item.originalPrice = calculatedItem.originalPrice;

    item.comparePrice = calculatedItem.comparePrice;

    item.price = calculatedItem.price;

    item.subtotal = roundPrice(
      calculatedItem.price * quantity
    );

    if (serverResult.available !== true) {
      markUnavailable(item, "out_of_stock");
    } else {
      markAvailable(item);
    }
  });
};

/* ============================================================
   APPLY SYNCHRONIZATION RESPONSE TO CART
============================================================ */

const applyCartSynchronization = (
  cartItems,
  responseItems
) => {
  if (
    !Array.isArray(cartItems) ||
    !Array.isArray(responseItems)
  ) {
    return;
  }

  const serverItemsMap = new Map();

  responseItems.forEach((serverItem) => {
    if (
      serverItem?.product_id == null ||
      serverItem?.sku_attr == null
    ) {
      return;
    }

    serverItemsMap.set(
      getSkuKey(
        serverItem.product_id,
        serverItem.sku_attr
      ),
      serverItem
    );
  });

  /*
    First update every cart row with its current SKU.
  */

  cartItems.forEach((cartItem) => {
    const serverItem = serverItemsMap.get(
      getSkuKey(
        cartItem.id,
        cartItem.selectedSku?.sku_attr
      )
    );

    if (!serverItem) {
      markUnavailable(cartItem, "sync_result_missing");
      return;
    }

    applyServerSku(cartItem, serverItem);
  });

  /*
    Recalculate each bundle only once.
  */

  const bundleGroups = new Map();

  cartItems.forEach((item) => {
    if (!item.bundleId) return;

    if (!bundleGroups.has(item.bundleId)) {
      bundleGroups.set(item.bundleId, []);
    }

    bundleGroups.get(item.bundleId).push(item);
  });

  bundleGroups.forEach((items) => {
    synchronizeBundle(items, serverItemsMap);
  });

  saveCart(cartItems);
};

/* ============================================================
   SYNCHRONIZE CART WITH DJANGO
============================================================ */

export const synchronizeCart = createAsyncThunk(
  "cart/synchronizeCart",

  async (_, { getState, rejectWithValue }) => {
    try {
      const cartItems =
        getState().cart?.cartItems || [];

      if (!cartItems.length) {
        return { items: [] };
      }

      /*
        Send each unique product + SKU only once.
        Bundle rows sharing a SKU do not create duplicate requests.
      */

      const uniqueItems = new Map();

      cartItems.forEach((item) => {
        if (
          item?.id == null ||
          !item.selectedSku?.sku_attr
        ) {
          return;
        }

        const key = getSkuKey(
          item.id,
          item.selectedSku.sku_attr
        );

        if (!uniqueItems.has(key)) {
          uniqueItems.set(key, {
            product_id: item.id,
            sku_attr: item.selectedSku.sku_attr,
          });
        }
      });

      if (!uniqueItems.size) {
        return { items: [] };
      }

      const response = await ApiInstance.post(
        "/cart/synchronize/",
        {
          items: Array.from(uniqueItems.values()),
        }
      );

      const responseItems = response?.data?.items;

      if (!Array.isArray(responseItems)) {
        throw new Error(
          "Invalid cart synchronization response."
        );
      }

      return {
        items: responseItems,
      };
    } catch (error) {
      console.error(
        "Cart synchronization failed:",
        error
      );

      return rejectWithValue(
        error?.response?.data ||
          error.message ||
          "Cart synchronization failed."
      );
    }
  }
);

/* ============================================================
   INITIAL STATE
============================================================ */

const initialCartState = {
  cartItems: getSavedCart(),

  buySingleItem: [],

  isOpen: false,

  syncStatus: "idle",

  syncError: null,
};

/* ============================================================
   CART SLICE
============================================================ */

export const cart_Slice = createSlice({
  name: "cart",

  initialState: initialCartState,

  reducers: {
    /* ================= SET CART ================= */

    setCartItems(state, action) {
      state.cartItems = Array.isArray(action.payload)
        ? action.payload
        : [];

      saveCart(state.cartItems);
    },

    /* ================= CART VISIBILITY ================= */

    setIsCartOpen(state, action) {
      state.isOpen = Boolean(action.payload);
    },

    /* ================= ADD NORMAL PRODUCT ================= */

    addToCart(state, action) {
      const item = action.payload;

      if (!isValidCartItem(item)) return;

      if (item.bundleId || item.isBundle) return;

      const quantity = Number(item.quantity ?? 1);
      const price = roundPrice(Number(item.price));

      const incomingItem = {
        ...item,
        quantity,
        price,
        subtotal: roundPrice(price * quantity),
      };

      const hasEnoughStock = canIncreaseCartItems(
        state.cartItems,
        [incomingItem]
      );

      if (!hasEnoughStock) return;

      refreshSkuStock(
        state.cartItems,
        [incomingItem]
      );

      const incomingSignature =
        getProductSignature(incomingItem);

      const existingItem = state.cartItems.find(
        (cartItem) =>
          !cartItem.bundleId &&
          !cartItem.isBundle &&
          getProductSignature(cartItem) ===
            incomingSignature
      );

      if (existingItem) {
        existingItem.selectedSku = {
          ...existingItem.selectedSku,
          ...incomingItem.selectedSku,
        };

        existingItem.name = incomingItem.name;

        existingItem.available_shipping =
          incomingItem.available_shipping;

        updateItemQuantity(
          existingItem,
          Number(existingItem.quantity) + quantity
        );
      } else {
        state.cartItems.push(incomingItem);
      }

      state.isOpen = true;

      saveCart(state.cartItems);
    },

    /* ================= ADD BUNDLE ================= */

    addBundleToCart(state, action) {
      const items = action.payload;

      if (
        !Array.isArray(items) ||
        items.length < 2
      ) {
        return;
      }

      const bundleId = items[0]?.bundleId;
      const bundleOfferId = items[0]?.bundleOfferId;

      if (!bundleId || !bundleOfferId) return;

      const isValidBundle = items.every(
        (item) =>
          isValidCartItem(item) &&
          item.bundleId === bundleId &&
          item.bundleOfferId === bundleOfferId &&
          String(item.id) === String(items[0].id) &&
          Number(item.quantity) === 1
      );

      if (!isValidBundle) return;

      const incomingItems = items.map(
        (item, index) => {
          const price = roundPrice(
            Number(item.price)
          );

          return {
            ...item,
            isBundle: true,
            bundlePosition:
              item.bundlePosition ?? index,
            quantity: 1,
            price,
            subtotal: price,
          };
        }
      );

      const hasEnoughStock = canIncreaseCartItems(
        state.cartItems,
        incomingItems
      );

      if (!hasEnoughStock) return;

      refreshSkuStock(
        state.cartItems,
        incomingItems
      );

      const incomingSignature =
        getBundleSignature(incomingItems);

      const existingGroups = groupCartItems(
        state.cartItems
      );

      const matchingBundle = existingGroups.find(
        (group) =>
          group.isBundle &&
          getBundleSignature(group.items) ===
            incomingSignature &&
          group.items.every(
            (item) =>
              Number(item.quantity) ===
              group.bundleQuantity
          )
      );

      if (matchingBundle) {
        matchingBundle.items.forEach((item) => {
          const existingItem =
            state.cartItems[item.cartIndex];

          updateItemQuantity(
            existingItem,
            Number(existingItem.quantity) + 1
          );
        });
      } else {
        const bundleIdExists =
          state.cartItems.some(
            (item) => item.bundleId === bundleId
          );

        if (bundleIdExists) return;

        state.cartItems.push(...incomingItems);
      }

      state.isOpen = true;

      saveCart(state.cartItems);
    },

    /* ================= BUY NOW ================= */

    buyNowItem(state, action) {
      const item = action.payload;

      if (!isValidCartItem(item)) return;

      if (item.bundleId || item.isBundle) return;

      const quantity = Number(item.quantity ?? 1);
      const price = roundPrice(Number(item.price));

      const incomingItem = {
        ...item,
        quantity,
        price,
        subtotal: roundPrice(price * quantity),
      };

      const hasEnoughStock = canIncreaseCartItems(
        [],
        [incomingItem]
      );

      if (!hasEnoughStock) return;

      state.cartItems = [incomingItem];

      state.isOpen = false;

      saveCart(state.cartItems);
    },

    /* ================= REMOVE PRODUCT ================= */

    removeFromCart(state, action) {
      const index = action.payload;
      const item = state.cartItems[index];

      if (!item) return;

      if (item.bundleId) {
        state.cartItems = state.cartItems.filter(
          (cartItem) =>
            cartItem.bundleId !== item.bundleId
        );
      } else {
        state.cartItems.splice(index, 1);
      }

      saveCart(state.cartItems);
    },

    /* ================= INCREASE QUANTITY ================= */

    addQuantity(state, action) {
      const index = action.payload;
      const item = state.cartItems[index];

      if (!item) return;

      const affectedItems = getAffectedItems(
        state.cartItems,
        item
      );

      if (!affectedItems.length) return;

      const requestedItems = affectedItems.map(
        (cartItem) => ({
          ...cartItem,
          quantity: 1,
        })
      );

      const hasEnoughStock = canIncreaseCartItems(
        state.cartItems,
        requestedItems
      );

      if (!hasEnoughStock) return;

      affectedItems.forEach((cartItem) => {
        updateItemQuantity(
          cartItem,
          Number(cartItem.quantity) + 1
        );
      });

      saveCart(state.cartItems);
    },

    /* ================= DECREASE QUANTITY ================= */

    subtractQuantity(state, action) {
      const index = action.payload;
      const item = state.cartItems[index];

      if (!item) return;

      const affectedItems = getAffectedItems(
        state.cartItems,
        item
      );

      if (!affectedItems.length) return;

      const canDecrease = affectedItems.every(
        (cartItem) =>
          Number(cartItem.quantity) > 1
      );

      if (!canDecrease) return;

      affectedItems.forEach((cartItem) => {
        updateItemQuantity(
          cartItem,
          Number(cartItem.quantity) - 1
        );
      });

      saveCart(state.cartItems);
    },
  },

  /* ========================================================
     ASYNC SYNCHRONIZATION
  ======================================================== */

  extraReducers: (builder) => {
    builder
      .addCase(synchronizeCart.pending, (state) => {
        state.syncStatus = "loading";
        state.syncError = null;
      })

      .addCase(synchronizeCart.fulfilled, (state, action) => {
        applyCartSynchronization(
          state.cartItems,
          action.payload.items
        );

        state.syncStatus = "succeeded";
        state.syncError = null;
      })

      .addCase(synchronizeCart.rejected, (state, action) => {
        state.syncStatus = "failed";
        state.syncError = action.payload || action.error.message;
      });
  },
});

/* ============================================================
   EXPORT ACTIONS
============================================================ */

export const {
  setCartItems,
  setIsCartOpen,
  addToCart,
  addBundleToCart,
  buyNowItem,
  removeFromCart,
  addQuantity,
  subtractQuantity,
} = cart_Slice.actions;

export default cart_Slice.reducer;
