
import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";

import CurrencyPrice from "../../../../common/CurrencyPrice";

import {
  getSkuImage,
  getSkuLabel,
} from "../../../utilis/bundleUtils";

import {
  roundPrice,
} from "../../../utilis/cartUtils";

export default function FixedAddBuyButtons({
  available,
  currentSku,
  productData,
  shippingInfo,
  quantity = 1,
  hasBundleOffers = false,
  bundleSelection = null,
  onAddToCart,
  add_item_to_cart,
  purchaseRef,
  bottomRef,
}) {
  const { t, i18n } = useTranslation();

  const [showFixed, setShowFixed] = useState(false);

  /* =====================================================
     PURCHASE MODE
  ===================================================== */

  const isBundleSelected =
    hasBundleOffers &&
    bundleSelection?.offerId != null &&
    bundleSelection.offerId !== "single" &&
    Number(bundleSelection.quantity) > 1;

  const isSelectionReady =
    !hasBundleOffers ||
    Boolean(bundleSelection);

  /* =====================================================
     SELECTED QUANTITY
  ===================================================== */

  const normalQuantity = Math.max(
    1,
    Number(quantity) || 1
  );

  const selectedQuantity =
    hasBundleOffers
      ? Number(bundleSelection?.quantity ?? 1)
      : normalQuantity;

  /* =====================================================
     SELECTED VARIANTS
  ===================================================== */

  const selectedSkus =
    hasBundleOffers
      ? Array.isArray(bundleSelection?.selectedSkus)
        ? bundleSelection.selectedSkus.filter(Boolean)
        : []
      : currentSku
        ? [currentSku]
        : [];

  const displaySku =
    selectedSkus[0] || currentSku;

  /* =====================================================
     AVAILABILITY
  ===================================================== */

  const resolvedAvailable =
    available != null
      ? Number(available)
      : Number(currentSku?.available_stock ?? 0);

  const isOutOfStock =
    !hasBundleOffers &&
    Number(currentSku?.available_stock ?? 0) < 1;

  const canPurchase =
    Boolean(productData?.id) &&
    isSelectionReady &&
    !isOutOfStock &&
    (
      hasBundleOffers
        ? bundleSelection?.available === true &&
          selectedSkus.length === selectedQuantity
        : Boolean(currentSku) &&
          Number.isFinite(resolvedAvailable) &&
          resolvedAvailable > 0
    );

  /* =====================================================
     PRODUCT NAME
  ===================================================== */

  const productName =
    (
      typeof productData?.name === "object"
        ? productData?.name?.[i18n.language] ||
          productData?.name?.[
            i18n.language?.split("-")[0]
          ] ||
          productData?.name?.en
        : productData?.name
    ) || "";

  /* =====================================================
     PRODUCT IMAGE FALLBACK
  ===================================================== */

  const fallbackImage =
    productData?.multimediaInfo?.main_image ||
    productData?.image ||
    productData?.images?.[0] ||
    "";

  /* =====================================================
     PRODUCT IMAGES
  ===================================================== */

  const imageSkus = isBundleSelected
    ? selectedSkus.slice(0, 2)
    : displaySku
      ? [displaySku]
      : [];

  const productImages = imageSkus.map((sku) => ({
    image:
      getSkuImage(sku) ||
      fallbackImage,

    label:
      getSkuLabel(sku) ||
      productName,
  }));

  /* =====================================================
     VARIANT LABEL
  ===================================================== */

  const variantLabel = displaySku
    ? getSkuLabel(displaySku)
    : "";

  const bundleVariantLabel =
    selectedSkus
      .map((sku) => getSkuLabel(sku))
      .filter(Boolean)
      .join(" / ");

  /* =====================================================
     PURCHASE LABEL
  ===================================================== */

  const purchaseLabel =
    isBundleSelected
      ? selectedQuantity === 2
        ? t("offersSection.duoOffer", {
            defaultValue: "Duo Offer",
          })
        : t("offersSection.bundleOffer", {
            defaultValue: "Holiday Offer",
          })
      : variantLabel || productName;

  /* =====================================================
     QUANTITY TRANSLATION

     Numbers are rendered separately from translations.
  ===================================================== */

  const itemsLabel =
    selectedQuantity === 1
      ? t("offersSection.items_one", {
          defaultValue: "Item",
        })
      : t("offersSection.items_other", {
          defaultValue: "Items",
        });

  /* =====================================================
     NORMAL PRODUCT PRICING
  ===================================================== */

  const skuPrice = Number(
    displaySku?.sellingPrice ?? 0
  );

  const normalUnitPrice =
    Number.isFinite(skuPrice) &&
    skuPrice > 0
      ? skuPrice
      : Number(productData?.price) || 0;

  const normalComparePrice = Math.max(
    normalUnitPrice,

    Number(
      displaySku?.comparePrice ||
      productData?.discount ||
      0
    ) || 0
  );

  /* =====================================================
     FINAL DISPLAY PRICE

     The displayed price always represents
     the complete purchase selection.
  ===================================================== */

  const rawPrice =
    hasBundleOffers
      ? Number(
          bundleSelection?.totalPrice ?? 0
        )
      : roundPrice(
          normalUnitPrice * normalQuantity
        );

  const comparePrice =
    hasBundleOffers
      ? Number(
          bundleSelection?.comparePrice ?? 0
        )
      : roundPrice(
          normalComparePrice * normalQuantity
        );

  const hasValidPrice =
    Number.isFinite(rawPrice) &&
    rawPrice >= 0 &&
    isSelectionReady &&
    selectedSkus.length > 0;

  /* =====================================================
     DISCOUNT PERCENTAGE
  ===================================================== */

  const discountPercent =
    hasValidPrice &&
    Number.isFinite(comparePrice) &&
    comparePrice > 0 &&
    comparePrice > rawPrice
      ? Math.round(
          (
            (comparePrice - rawPrice) /
            comparePrice
          ) * 100
        )
      : 0;

  /* =====================================================
     BUTTON LABEL

     No number interpolation.
  ===================================================== */

  const buttonLabel = isOutOfStock
    ? t("productPage.soldOut")
    : !canPurchase
      ? t("offersSection.unavailable", {
          defaultValue: "Unavailable",
        })
      : selectedQuantity > 1
        ? t("offersSection.addItemsToCart", {
            defaultValue: "Add to Cart",
          })
        : t("common.addToCart");

  /* =====================================================
     ADD TO CART

     SideCart controls the purchase action.

     This prevents the sticky button from adding
     a normal product when a bundle is selected.
  ===================================================== */

  const handleAddToCart = () => {
    if (
      !canPurchase ||
      !hasValidPrice
    ) {
      return false;
    }

    /* Preferred purchase handler */

    if (
      typeof onAddToCart === "function"
    ) {
      return onAddToCart();
    }

    /*
      Backward compatibility for normal products.

      Never fall back to a normal product handler
      when a bundle is selected.
    */

    if (
      isBundleSelected ||
      typeof add_item_to_cart !== "function"
    ) {
      return false;
    }

    return add_item_to_cart(
      displaySku,
      productData?.id,
      shippingInfo,
      productData?.name,
      selectedQuantity
    );
  };

  /* =====================================================
     SCROLL VISIBILITY

     Show only after the original purchase area
     has passed above the viewport.

     Hide when reaching the footer.
  ===================================================== */

  useEffect(() => {
    let animationFrame = null;

    const updateVisibility = () => {
      const purchaseElement =
        purchaseRef?.current;

      const bottomElement =
        bottomRef?.current;

      if (!purchaseElement) {
        setShowFixed(false);
        return;
      }

      const purchaseRect =
        purchaseElement.getBoundingClientRect();

      const originalButtonsPassed =
        purchaseRect.bottom <= 0;

      const reachedBottom =
        bottomElement
          ? bottomElement
              .getBoundingClientRect()
              .top < window.innerHeight
          : false;

      const shouldShow =
        originalButtonsPassed &&
        !reachedBottom;

      setShowFixed((previous) =>
        previous === shouldShow
          ? previous
          : shouldShow
      );
    };

    const scheduleVisibilityUpdate = () => {
      if (animationFrame !== null) {
        return;
      }

      animationFrame =
        window.requestAnimationFrame(() => {
          animationFrame = null;

          updateVisibility();
        });
    };

    /* Listen for scroll and viewport changes */

    window.addEventListener(
      "scroll",
      scheduleVisibilityUpdate,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      scheduleVisibilityUpdate
    );

    /*
      Observe changes in purchase area height.

      Important when switching from a single
      product to an expanded bundle offer.
    */

    let resizeObserver = null;

    if (
      typeof ResizeObserver !== "undefined"
    ) {
      resizeObserver = new ResizeObserver(
        scheduleVisibilityUpdate
      );

      if (purchaseRef?.current) {
        resizeObserver.observe(
          purchaseRef.current
        );
      }

      if (bottomRef?.current) {
        resizeObserver.observe(
          bottomRef.current
        );
      }
    }

    updateVisibility();

    return () => {
      window.removeEventListener(
        "scroll",
        scheduleVisibilityUpdate
      );

      window.removeEventListener(
        "resize",
        scheduleVisibilityUpdate
      );

      resizeObserver?.disconnect();

      if (animationFrame !== null) {
        window.cancelAnimationFrame(
          animationFrame
        );
      }
    };
  }, [
    purchaseRef,
    bottomRef,
    productData?.id,
    hasBundleOffers,
    selectedQuantity,
  ]);

  /* =====================================================
     HIDE WHEN NOT REQUIRED
  ===================================================== */

  if (
    !showFixed ||
    !productData ||
    !isSelectionReady
  ) {
    return null;
  }

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <FixedPurchaseBar>
      <BarInner dir={i18n.dir()}>

        {/* ================= PRODUCT INFORMATION ================= */}

        <ProductInfo>

          {/* PRODUCT IMAGES */}

          <ImageGroup
            $isBundle={isBundleSelected}
          >
            {productImages.length > 0 ? (
              productImages.map((item, index) =>
                item.image ? (
                  <ProductImage
                    key={index}
                    src={item.image}
                    alt={item.label}
                    loading="lazy"
                    $isBundle={isBundleSelected}
                  />
                ) : (
                  <ImagePlaceholder
                    key={index}
                    $isBundle={isBundleSelected}
                  />
                )
              )
            ) : (
              <ImagePlaceholder />
            )}

            {/* Additional bundle products */}

            {isBundleSelected &&
              selectedQuantity > 2 && (
                <MoreImages>
                  +{selectedQuantity - 2}
                </MoreImages>
              )}
          </ImageGroup>

          {/* ================= PRODUCT META ================= */}

          <ProductMeta>

            {/* Product or offer label */}

            {purchaseLabel && (
              <VariantLabel
                title={
                  isBundleSelected
                    ? bundleVariantLabel
                    : variantLabel
                }
              >
                {purchaseLabel}

                {selectedQuantity > 1 && (
                  <QuantityLabel>
                    {" · "}

                    <bdi>
                      {selectedQuantity}
                    </bdi>

                    {" "}

                    {itemsLabel}
                  </QuantityLabel>
                )}
              </VariantLabel>
            )}

            {/* Selected bundle variants */}

            {isBundleSelected &&
              bundleVariantLabel && (
                <BundleVariantLabel
                  title={bundleVariantLabel}
                >
                  {bundleVariantLabel}
                </BundleVariantLabel>
              )}

            {/* ================= PRICE ================= */}

            {hasValidPrice && (
              <PriceLine>
                <ProductPrice>
                  <CurrencyPrice
                    price={rawPrice}
                  />
                </ProductPrice>

                {/* Original bundle price */}

                {isBundleSelected &&
                  comparePrice > rawPrice && (
                    <ComparePrice>
                      <CurrencyPrice
                        price={comparePrice}
                      />
                    </ComparePrice>
                  )}

                {/* Discount percentage */}

                {discountPercent > 0 && (
                  <DiscountBadge
                    dir={i18n.dir()}
                  >
                    {t("productInfo.save", {
                      defaultValue: "Save",
                    })}

                    {" "}

                    <bdi>
                      {discountPercent}%
                    </bdi>
                  </DiscountBadge>
                )}
              </PriceLine>
            )}
          </ProductMeta>
        </ProductInfo>

        {/* ================= ADD TO CART BUTTON ================= */}

        <AddButton
          type="button"
          dir={i18n.dir()}
          className={
            isOutOfStock
              ? "out-of-stock"
              : ""
          }
          disabled={
            !canPurchase ||
            !hasValidPrice
          }
          onClick={handleAddToCart}
          aria-label={buttonLabel}
        >
          <span>
            {buttonLabel}
          </span>
        </AddButton>
      </BarInner>
    </FixedPurchaseBar>
  );
}

/* ============================================================
   FIXED BAR
============================================================ */

const FixedPurchaseBar = styled.div`
  position: fixed;

  right: 0;
  bottom: 0;

  z-index: 1000;

  width: 30%;

  padding: 10px 20px;

  background: rgba(255, 255, 255, 0.96);

  border-top: 1px solid #e8e4df;

  box-shadow: 0 -5px 20px
    rgba(0, 0, 0, 0.06);

  backdrop-filter: blur(10px);

  box-sizing: border-box;

  @media (max-width: 1120px) {
    width: 100%;
  }

  @media (max-width: 480px) {
    padding: 10px 12px;

    padding-bottom: max(
      10px,
      env(safe-area-inset-bottom)
    );
  }
`;

/* ============================================================
   INNER LAYOUT
============================================================ */

const BarInner = styled.div`
  width: 100%;

  max-width: 700px;

  margin: 0 auto;

  display: flex;

  align-items: center;

  justify-content: space-between;

  gap: 14px;

  box-sizing: border-box;

  @media (max-width: 480px) {
    gap: 10px;
  }

  @media (max-width: 360px) {
    gap: 8px;
  }
`;

/* ============================================================
   PRODUCT INFO
============================================================ */

const ProductInfo = styled.div`
  display: flex;

  align-items: center;

  gap: 12px;

  min-width: 0;

  flex: 1 1 auto;

  @media (max-width: 480px) {
    gap: 8px;
  }
`;

/* ============================================================
   PRODUCT IMAGE GROUP
============================================================ */

const ImageGroup = styled.div`
  position: relative;

  display: flex;

  align-items: center;

  flex-shrink: 0;

  gap: ${({ $isBundle }) =>
    $isBundle ? "3px" : "0"};

  @media (max-width: 380px) {
    gap: 2px;
  }
`;

/* ============================================================
   PRODUCT IMAGE
============================================================ */

const ProductImage = styled.img`
  display: block;

  flex-shrink: 0;

  width: ${({ $isBundle }) =>
    $isBundle ? "34px" : "48px"};

  height: 48px;

  object-fit: cover;

  border: 1px solid #e8e4df;

  border-radius: 3px;

  background: #faf8f5;

  box-sizing: border-box;

  @media (max-width: 480px) {
    width: ${({ $isBundle }) =>
      $isBundle ? "29px" : "42px"};

    height: 42px;
  }

  @media (max-width: 380px) {
    width: ${({ $isBundle }) =>
      $isBundle ? "25px" : "38px"};

    height: 38px;
  }
`;

/* ============================================================
   IMAGE PLACEHOLDER
============================================================ */

const ImagePlaceholder = styled.div`
  flex-shrink: 0;

  width: ${({ $isBundle }) =>
    $isBundle ? "34px" : "48px"};

  height: 48px;

  border: 1px solid #e8e4df;

  border-radius: 3px;

  background: #faf8f5;

  box-sizing: border-box;

  @media (max-width: 480px) {
    width: ${({ $isBundle }) =>
      $isBundle ? "29px" : "42px"};

    height: 42px;
  }

  @media (max-width: 380px) {
    width: ${({ $isBundle }) =>
      $isBundle ? "25px" : "38px"};

    height: 38px;
  }
`;

/* ============================================================
   ADDITIONAL IMAGE COUNT
============================================================ */

const MoreImages = styled.span`
  position: absolute;

  inset-inline-end: -4px;

  bottom: -4px;

  display: flex;

  align-items: center;

  justify-content: center;

  min-width: 18px;

  height: 18px;

  padding: 0 3px;

  background: #333;

  color: #fff;

  border: 1px solid #fff;

  border-radius: 3px;

  font-size: 9px;

  font-weight: 500;

  box-sizing: border-box;
`;

/* ============================================================
   PRODUCT META
============================================================ */

const ProductMeta = styled.div`
  display: flex;

  flex-direction: column;

  gap: 3px;

  min-width: 0;

  flex: 1;
`;

/* ============================================================
   VARIANT / OFFER LABEL
============================================================ */

const VariantLabel = styled.span`
  display: block;

  overflow: hidden;

  white-space: nowrap;

  text-overflow: ellipsis;

  max-width: 260px;

  font-size: 0.7rem;

  color: #96918a;

  letter-spacing: 0.02em;

  line-height: 1.4;

  @media (max-width: 480px) {
    max-width: 160px;
  }
`;

const QuantityLabel = styled.span`
  font-size: inherit;

  color: #81786c;

  white-space: nowrap;
`;

const BundleVariantLabel = styled.span`
  display: block;

  min-width: 0;

  overflow: hidden;

  white-space: nowrap;

  text-overflow: ellipsis;

  font-size: 0.62rem;

  color: #96918a;

  line-height: 1.4;

  @media (max-width: 380px) {
    font-size: 0.58rem;
  }
`;

/* ============================================================
   PRICE LINE
============================================================ */

const PriceLine = styled.div`
  display: flex;

  flex-wrap: wrap;

  align-items: center;

  gap: 3px 6px;

  min-width: 0;
`;

const ProductPrice = styled.span`
  font-size: 0.82rem;

  font-weight: 600;

  color: #cc3000;

  white-space: nowrap;

  @media (max-width: 480px) {
    font-size: 0.78rem;
  }
`;

const ComparePrice = styled.span`
  font-size: 0.65rem;

  color: #96918a;

  text-decoration: line-through;

  white-space: nowrap;
`;

const DiscountBadge = styled.span`
  padding: 2px 5px;

  background: #f4e9dc;

  color: #664627;

  font-size: 0.68rem;

  font-weight: 600;

  white-space: nowrap;

  text-transform: uppercase;

  @media (max-width: 480px) {
    font-size: 0.6rem;

    padding: 2px 4px;
  }
`;

/* ============================================================
   ADD TO CART — BLACK
============================================================ */

const AddButton = styled.button`
  flex: 0 0 auto;

  display: flex;

  align-items: center;

  justify-content: center;

  gap: 10px;

  min-height: 50px;

  max-width: 52%;

  padding: 8px 26px;

  border: 1px solid #111;

  background: #111;

  color: #fff;

  font-family: inherit;

  font-size: 14px;

  font-weight: 500;

  letter-spacing: 0.3px;

  text-transform: uppercase;

  text-align: center;

  line-height: 1.4;

  cursor: pointer;

  box-sizing: border-box;

  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    opacity 0.2s ease;

  -webkit-tap-highlight-color: transparent;

  span {
    min-width: 0;

    overflow-wrap: anywhere;
  }

  svg {
    font-size: 13px;

    flex-shrink: 0;

    transition: transform 0.2s ease;
  }

  &:hover:not(:disabled) {
    background: #2a2a2a;

    border-color: #2a2a2a;

    svg {
      transform: translateX(3px);
    }
  }

  &:focus-visible {
    outline: 2px solid #9b815f;

    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.45;

    cursor: not-allowed;
  }

  &.out-of-stock {
    background: #888;

    border-color: #888;
  }

  @media (max-width: 600px) {
    min-height: 48px;

    padding: 8px 16px;

    font-size: 13px;
  }

  @media (max-width: 380px) {
    padding: 8px 10px;

    font-size: 11px;

    svg {
      display: none;
    }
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
