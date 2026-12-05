
import { createSlice } from "@reduxjs/toolkit";

import {
  roundPrice,
  canIncreaseCartItems,
  groupCartItems,
} from "../utilis/cartUtils";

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

          Number(
            item.originalPrice ?? item.price
          ),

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
   INITIAL STATE
============================================================ */

const initialCartState = {
  cartItems: getSavedCart(),

  buySingleItem: [],

  isOpen: false,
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

      /* Prevent bundle items entering as normal products */

      if (item.bundleId || item.isBundle) {
        return;
      }

      const quantity = Number(item.quantity ?? 1);
      const price = roundPrice(Number(item.price));

      const incomingItem = {
        ...item,

        quantity,

        price,

        subtotal: roundPrice(price * quantity),
      };

      /* Validate stock across the entire cart */

      const hasEnoughStock = canIncreaseCartItems(
        state.cartItems,
        [incomingItem]
      );

      if (!hasEnoughStock) return;

      /* Refresh stock information */

      refreshSkuStock(
        state.cartItems,
        [incomingItem]
      );

      /* Find identical NORMAL product only */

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
        /* Merge identical normal products */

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
        /* Add as a separate normal product */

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

      const bundleOfferId =
        items[0]?.bundleOfferId;

      if (!bundleId || !bundleOfferId) return;

      /* Validate bundle structure */

      const isValidBundle = items.every(
        (item) =>
          isValidCartItem(item) &&
          item.bundleId === bundleId &&
          item.bundleOfferId === bundleOfferId &&
          String(item.id) === String(items[0].id) &&
          Number(item.quantity) === 1
      );

      if (!isValidBundle) return;

      /* Normalize bundle items */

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

      /* Validate stock across normal and bundle products */

      const hasEnoughStock = canIncreaseCartItems(
        state.cartItems,
        incomingItems
      );

      if (!hasEnoughStock) return;

      /* Refresh stock information */

      refreshSkuStock(
        state.cartItems,
        incomingItems
      );

      /* Find identical existing bundle */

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
        /* Merge identical bundle */

        matchingBundle.items.forEach((item) => {
          const existingItem =
            state.cartItems[item.cartIndex];

          updateItemQuantity(
            existingItem,
            Number(existingItem.quantity) + 1
          );
        });
      } else {
        /* Add a new bundle */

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

      if (item.bundleId || item.isBundle) {
        return;
      }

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

      /* Preserve existing Buy Now behavior */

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
        /* Remove the complete bundle */

        state.cartItems = state.cartItems.filter(
          (cartItem) =>
            cartItem.bundleId !== item.bundleId
        );
      } else {
        /* Remove only the normal product */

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

      /* Request one additional product or bundle */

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

      /* Update all affected quantities */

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

      /* Minimum quantity is one */

      const canDecrease = affectedItems.every(
        (cartItem) =>
          Number(cartItem.quantity) > 1
      );

      if (!canDecrease) return;

      /* Update all affected quantities */

      affectedItems.forEach((cartItem) => {
        updateItemQuantity(
          cartItem,
          Number(cartItem.quantity) - 1
        );
      });

      saveCart(state.cartItems);
    },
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
