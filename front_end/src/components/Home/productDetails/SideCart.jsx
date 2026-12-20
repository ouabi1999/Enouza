
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import styled from "styled-components";

import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import AutoAwesomeMotionOutlinedIcon from "@mui/icons-material/AutoAwesomeMotionOutlined";

import ClickAwayListener from "@mui/material/ClickAwayListener";

import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import ProductTrustBanner from "./ProductsTrustBanner";
import FixedAddBuyButtons from "./FixedAddBuyButtons";
import ProductBundleOffer from "./ProductBundleOffer";

import {
  canIncreaseCartItems,
} from "../../../utilis/cartUtils";

function SideCart(props) {
  const purchaseRef = useRef(null);

  const { t, i18n } = useTranslation();

  /* =====================================================
     REDUX
  ===================================================== */

  const productData = useSelector(
    (state) => state.product.productData
  );

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  /* =====================================================
     LOCAL STATE
  ===================================================== */

  const [
    bundleSelection,
    setBundleSelection,
  ] = useState(null);

  const savedCountry =
    window.localStorage.getItem("country");

  /* =====================================================
     PROPS
  ===================================================== */

  const {
    shippingInfo,

    addQuantity,

    maxOrderWorning,

    setMaxOrderWorning,

    subtractQuantity,

    quantity,

    add_item_to_cart,

    buy_Now_item,

    add_bundle_to_cart,

    currentSku,

    setShippingInfo,

    footerRef,
  } = props;

  /* =====================================================
     AVAILABLE STOCK
  ===================================================== */

 const available = Number(
  currentSku?.available_stock ?? 0
);

const isOutOfStock =
  !currentSku ||
  !Number.isFinite(available) ||
  available < 1;

  /* =====================================================
     VALIDATE CONFIGURED BUNDLE OFFERS
  ===================================================== */

  const hasBundleOffers =
    productData?.bundle_offers?.enabled === true &&
    Array.isArray(
      productData.bundle_offers.offers
    ) &&
    productData.bundle_offers.offers.some(
      (offer) =>
        offer?.id != null &&
        String(offer.id) !== "single" &&
        Number.isInteger(
          Number(offer.quantity)
        ) &&
        Number(offer.quantity) >= 2 &&
        Number(offer.quantity) <= 20 &&
        Number(offer.discount_percentage) > 0 &&
        Number(offer.discount_percentage) <= 100 &&
        [
          "additional_items",
          "all_items",
        ].includes(offer.discount_type)
    );

  /* =====================================================
     NORMAL PRODUCT STOCK VALIDATION
  ===================================================== */

  const canAddSingleProduct =
    !isOutOfStock &&
    canIncreaseCartItems(
      cartItems,
      [
        {
          id: productData?.id,

          selectedSku: currentSku,

          quantity: Number(quantity),
        },
      ]
    );

  /* =====================================================
     INCREASE QUANTITY VALIDATION
  ===================================================== */

  const canIncreaseQuantity =
    !isOutOfStock &&
    canIncreaseCartItems(
      cartItems,
      [
        {
          id: productData?.id,

          selectedSku: currentSku,

          quantity: Number(quantity) + 1,
        },
      ]
    );

  /* =====================================================
     RESET BUNDLE SELECTION
  ===================================================== */

  useEffect(() => {
    if (!hasBundleOffers) {
      setBundleSelection(null);
    }
  }, [hasBundleOffers]);

  /* =====================================================
     ORIGINAL WARNING BEHAVIOR
  ===================================================== */

  useEffect(() => {
    if (!maxOrderWorning) return;

    const handleScroll = () => {
      setMaxOrderWorning(false);
    };

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );
    };
  }, [
    maxOrderWorning,
    setMaxOrderWorning,
  ]);

  /* =====================================================
     DEFAULT DELIVERY INFORMATION
  ===================================================== */

  useEffect(() => {
    setShippingInfo((previous) => {
      const today = new Date();

      const date1 = new Date(today);
      const date2 = new Date(today);

      const from = Number(
        previous?.from ?? 5
      );

      const to = Number(
        previous?.to ?? 7
      );

      date1.setDate(
        date1.getDate() + from
      );

      date2.setDate(
        date2.getDate() + to
      );

      return {
        ...previous,

        date1: date1.toDateString(),

        date2: date2.toDateString(),
      };
    });
  }, [setShippingInfo]);

  /* =====================================================
     ADD NORMAL PRODUCT
  ===================================================== */

  const handleAddSingleProduct = () => {
    if (!canAddSingleProduct) {
      setMaxOrderWorning(true);

      return false;
    }

    return add_item_to_cart(
      currentSku,

      productData?.id,

      shippingInfo,

      productData?.name,

      Number(quantity)
    );
  };

  /* =====================================================
     FIXED PURCHASE BUTTON HANDLER

     Use the same selection as the main purchase area.
  ===================================================== */

  const handleFixedAddToCart = () => {
    /* ================= NORMAL PRODUCT ================= */

    if (!hasBundleOffers) {
      return handleAddSingleProduct();
    }

    /* ================= BUNDLE VALIDATION ================= */

    if (
      !bundleSelection ||
      !bundleSelection.available ||
      !Array.isArray(
        bundleSelection.selectedSkus
      ) ||
      bundleSelection.selectedSkus.length !==
        Number(bundleSelection.quantity)
    ) {
      setMaxOrderWorning(true);

      return false;
    }

    const selectedSkus =
      bundleSelection.selectedSkus;

    /* Revalidate stock before adding */

    const requestedItems =
      selectedSkus.map((sku) => ({
        id: productData?.id,

        selectedSku: sku,

        quantity: 1,
      }));

    const hasEnoughStock =
      canIncreaseCartItems(
        cartItems,

        requestedItems
      );

    if (!hasEnoughStock) {
      setMaxOrderWorning(true);

      return false;
    }

    /* ================= SINGLE ITEM OFFER ================= */

    if (
      bundleSelection.offerId === "single"
    ) {
      return add_item_to_cart(
        selectedSkus[0],

        productData?.id,

        shippingInfo,

        productData?.name,

        1
      );
    }

    /* ================= BUNDLE OFFER ================= */

    return add_bundle_to_cart(
      selectedSkus,

      bundleSelection.offerId
    );
  };

  /* =====================================================
     FIXED BUTTON AVAILABILITY
  ===================================================== */

  const fixedPurchaseAvailable =
    hasBundleOffers
      ? Boolean(
          bundleSelection?.available
        )
      : canAddSingleProduct;

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <Container>
      {/* =====================================================
          SHIPPING / DELIVERY
      ===================================================== */}

      <Section>
        <ShippingRow>
          <ShippingLeft>
            <IconBox>
              <LocalShippingOutlinedIcon />
            </IconBox>

            <ShippingContent>
              <ShippingValue>
                {savedCountry
                  ? `${t(
                      "shoppingCart.freeExpressTo"
                    )} ${t(
                      `countries.${savedCountry}`
                    )}`
                  : t(
                      "purchaseOptions.free_Shipping"
                    )}
              </ShippingValue>

              <SmallLabel>
                5 - 10{" "}
                {t(
                  "purchaseOptions.business_days"
                )}
              </SmallLabel>
            </ShippingContent>
          </ShippingLeft>
        </ShippingRow>
      </Section>

      {/* =====================================================
          PURCHASE AREA

          Always observe the purchase area, whether
          normal products or bundle offers are shown.
      ===================================================== */}

      <PurchaseArea ref={purchaseRef}>
        {hasBundleOffers ? (
          <ProductBundleOffer
            key={productData?.id}

            productData={productData}

            currentSku={currentSku}

            shippingInfo={shippingInfo}

            add_item_to_cart={
              add_item_to_cart
            }

            add_bundle_to_cart={
              add_bundle_to_cart
            }

            onSelectionChange={
              setBundleSelection
            }
          />
        ) : (
          <QuantitySection>
            <QuantityHeader>
              <QuantityTitle>
                <IconBox>
                  <AutoAwesomeMotionOutlinedIcon />
                </IconBox>

                <span>
                  {t(
                    "purchaseOptions.Quantity"
                  )}
                </span>
              </QuantityTitle>
            </QuantityHeader>

            <QuantityArea>
              <QuantityRow>
                {/* ================= QUANTITY CONTROLS ================= */}

                <QuantityControls>
                  <QuantityButton
                    type="button"

                    aria-label={t(
                      "common.decreaseQuantity",
                      {
                        defaultValue:
                          "Decrease quantity",
                      }
                    )}

                    onClick={
                      subtractQuantity
                    }

                    disabled={
                      quantity <= 1
                    }
                  >
                    −
                  </QuantityButton>

                  <QuantityValue>
                    {quantity}
                  </QuantityValue>

                  <QuantityButton
                    type="button"

                    aria-label={t(
                      "common.increaseQuantity",
                      {
                        defaultValue:
                          "Increase quantity",
                      }
                    )}

                    onClick={
                      addQuantity
                    }

                    disabled={
                      !canIncreaseQuantity
                    }
                  >
                    +
                  </QuantityButton>
                </QuantityControls>

                {/* ================= ADD TO CART ================= */}

                <AddButton
                  type="button"

                  dir={i18n.dir()}

                  className={
                    isOutOfStock
                      ? "out-of-stock"
                      : ""
                  }

                  disabled={
                    !canAddSingleProduct
                  }

                  onClick={
                    handleAddSingleProduct
                  }
                >
                  <span>
                    {isOutOfStock
                      ? t(
                          "productPage.soldOut"
                        )
                      : !canAddSingleProduct
                        ? t(
                            "bundle.unavailable",
                            {
                              defaultValue:
                                "Unavailable",
                            }
                          )
                        : t(
                            "common.addToCart"
                          )}
                  </span>
                </AddButton>
              </QuantityRow>

              {/* ================= STOCK WARNING ================= */}

              <ClickAwayListener
                mouseEvent="onMouseDown"

                touchEvent="onTouchEnd"

                onClickAway={() =>
                  setMaxOrderWorning(false)
                }
              >
                <Warning
                  role="status"

                  className={
                    maxOrderWorning ||
                    (
                      !isOutOfStock &&
                      !canAddSingleProduct
                    )
                      ? "max-order-warning"
                      : "not-show"
                  }
                >
                  {t(
                    "purchaseOptions.max-order-warning"
                  )}
                </Warning>
              </ClickAwayListener>
            </QuantityArea>
          </QuantitySection>
        )}
      </PurchaseArea>

      {/* =====================================================
          FIXED PURCHASE BAR
      ===================================================== */}

      <FixedAddBuyButtons
        currentSku={currentSku}

        productData={productData}

        shippingInfo={shippingInfo}

        quantity={quantity}

        available={
          fixedPurchaseAvailable ? 1 : 0
        }

        hasBundleOffers={
          hasBundleOffers
        }

        bundleSelection={
          hasBundleOffers
            ? bundleSelection
            : null
        }

        onAddToCart={
          handleFixedAddToCart
        }

        buy_Now_item={
          buy_Now_item
        }

        add_item_to_cart={
          handleFixedAddToCart
        }

        add_bundle_to_cart={
          add_bundle_to_cart
        }

        purchaseRef={
          purchaseRef
        }

        bottomRef={
          footerRef
        }
      />

      {/* =====================================================
          TRUST FOOTER
      ===================================================== */}

      {<SecureCheckout>
        <ProductTrustBanner />
      </SecureCheckout>}
    </Container>
  );
}

export default SideCart;

/* =========================================================
   MAIN CONTAINER
========================================================= */

const Container = styled.div`
  width: 100%;

  box-sizing: border-box;

  padding: 22px 0 4px;

  color: #1c1c1c;

  font-family: inherit;
`;

/* =========================================================
   PURCHASE AREA
========================================================= */

const PurchaseArea = styled.div`
  width: 100%;

  min-width: 0;

  box-sizing: border-box;
`;

/* =========================================================
   SHIPPING SECTION
========================================================= */

const Section = styled.div`
  width: 100%;
`;

/* =========================================================
   SHIPPING ROW
========================================================= */

const ShippingRow = styled.div`
  display: flex;

  align-items: center;

  justify-content: space-between;

  min-height: 44px;

  gap: 12px;

  & + & {
    margin-top: 4px;
  }
`;

const ShippingLeft = styled.div`
  display: flex;

  align-items: center;

  min-width: 0;

  gap: 11px;
`;

const IconBox = styled.div`
  display: flex;

  align-items: center;

  justify-content: center;

  flex-shrink: 0;

  width: 30px;

  height: 30px;

  border: 1px solid #e6dfd6;

  border-radius: 50%;

  background: #faf8f5;

  color: #9b815f;

  svg {
    font-size: 16px;
  }
`;

const ShippingContent = styled.div`
  display: flex;

  flex-direction: column;

  min-width: 0;

  gap: 2px;
`;

const SmallLabel = styled.span`
  font-size: 0.66rem;

  color: #96918a;

  letter-spacing: 0.02em;
`;

const ShippingValue = styled.span`
  overflow: hidden;

  max-width: 260px;

  white-space: nowrap;

  text-overflow: ellipsis;

  font-size: 0.81rem;

  font-weight: 600;

  color: #2b2b2b;
`;

/* =========================================================
   QUANTITY SECTION
========================================================= */

const QuantitySection = styled.div`
  padding: 18px 0 18px;
`;

const QuantityHeader = styled.div`
  display: flex;

  align-items: center;

  justify-content: space-between;

  gap: 12px;

  margin-bottom: 12px;
`;

const QuantityTitle = styled.div`
  display: flex;

  align-items: center;

  gap: 8px;

  font-size: 0.81rem;

  font-weight: 600;

  color: #292929;

  svg {
    font-size: 18px;

    color: #9b815f;
  }
`;

const QuantityArea = styled.div`
  display: flex;

  flex-direction: column;

  align-items: stretch;

  min-height: 48px;
`;

const QuantityRow = styled.div`
  display: flex;

  align-items: stretch;

  flex-wrap: nowrap;

  gap: 10px;

  width: 100%;
`;

/* =========================================================
   QUANTITY CONTROLS
========================================================= */

const QuantityControls = styled.div`
  display: flex;

  align-items: center;

  height: 48px;

  flex-shrink: 0;

  border: 1px solid #ddd7ce;

  border-radius: 3px;

  overflow: hidden;

  background: #fff;
`;

const QuantityButton = styled.button`
  display: flex;

  align-items: center;

  justify-content: center;

  width: 40px;

  height: 48px;

  padding: 0;

  border: 0;

  background: #faf9f7;

  color: #2b2b2b;

  font-size: 18px;

  cursor: pointer;

  transition:
    background 180ms ease,
    color 180ms ease;

  -webkit-tap-highlight-color: transparent;

  &:hover:not(:disabled) {
    background: #f1ede7;

    color: #9b815f;
  }

  &:disabled {
    opacity: 0.35;

    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid #9b815f;

    outline-offset: -2px;
  }
`;

const QuantityValue = styled.span`
  display: flex;

  align-items: center;

  justify-content: center;

  width: 44px;

  height: 48px;

  border-left: 1px solid #ddd7ce;

  border-right: 1px solid #ddd7ce;

  font-size: 0.82rem;

  color: #292929;

  font-variant-numeric: tabular-nums;
`;

/* =========================================================
   STOCK WARNING
========================================================= */

const Warning = styled.span`
  min-height: 16px;

  margin-top: 6px;

  font-size: 0.68rem;

  color: #c84c4c;

  line-height: 1.5;

  &.not-show {
    visibility: hidden;
  }

  &.max-order-warning {
    visibility: visible;

    animation: warning 220ms ease;
  }

  @keyframes warning {
    from {
      opacity: 0;

      transform: translateY(-3px);
    }

    to {
      opacity: 1;

      transform: translateY(0);
    }
  }

  @media (
    prefers-reduced-motion: reduce
  ) {
    animation: none;
  }
`;

/* =========================================================
   ADD TO CART BUTTON
========================================================= */

const AddButton = styled.button`
  position: relative;

  display: flex;

  align-items: center;

  justify-content: center;

  gap: 10px;

  flex: 1 1 auto;

  min-width: 0;

  min-height: 48px;

  padding: 12px 22px;

  border-radius: 3px;

  background: #333333;

  color: #fff;

  font-size: 0.89rem;

  font-weight: 560;

  text-transform: capitalize;

  cursor: pointer;

  box-sizing: border-box;

  transition:
    background 180ms ease,
    border-color 180ms ease,
    transform 180ms ease,
    box-shadow 180ms ease;

  svg {
    font-size: 13px;

    flex-shrink: 0;

    transition: transform 180ms ease;
  }

  &:hover:not(:disabled) {
    background: #524f4d;

    svg {
      transform: translateX(3px);
    }
  }

  &:active:not(:disabled) {
    transform: scale(0.99);
  }

  &:focus-visible {
    outline: 2px solid #9b815f;

    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.45;

    cursor: not-allowed;
  }

  &.out-of-stock::after {
    content: "";

    position: absolute;

    width: 100%;

    height: 2px;

    background: #000;

    top: 50%;

    left: 50%;

    transform:
      translate(-50%, -50%)
      rotate(-8deg);

    pointer-events: none;
  }

  @media (max-width: 400px) {
    width: 100%;

    min-height: 48px;
  }

  @media (
    prefers-reduced-motion: reduce
  ) {
    transition: none;

    svg {
      transition: none;
    }
  }
`;

/* =========================================================
   TRUST FOOTER
========================================================= */

const SecureCheckout = styled.div`
  text-align: center;
`;
