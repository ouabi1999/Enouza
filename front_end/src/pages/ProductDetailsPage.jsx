
import React, {
  useEffect,
  useState,
  useRef,
} from "react";

import styled from "styled-components";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import SEO from "../components/SEO/SEO";
import ProductLayout from "../components/Home/ProductLayout";
import AboutProductLayout from "../components/Home/aboutProduct/AboutProductLayout";
import PopUpShoppingMethod from "../components/Home/productDetails/PopUpShoppingMethod";

import {
  addToCart,
  buyNowItem,
  setIsCartOpen,
  addBundleToCart,
} from "../features/cartSlice";

import {
  getProductDetails,
  setProductDetails,
} from "../features/productDetails_slice";

import {
  calculateBundle,
} from "../utilis/bundleUtils";

import {
  roundPrice,
  canIncreaseCartItems,
} from "../utilis/cartUtils";

import "react-toastify/dist/ReactToastify.css";

import PageNoteFound from "../../common/PageNoteFound";
import NewArrival from "../components/newArrival/NewArrival";
import ApiInstance from "../../common/baseUrl";
import ProductDetailsSkeleton from "../components/Services/skeletons/ProductDetailsSkeleton";
import SlideOutShoppingCart from "../components/Cart/SlideOutShoppingCart";

import {
  trackAddToCart,
  trackBeginCheckout,
  trackViewItem,
} from "../utilis/analytics";

import FAQ from "../components/user_Dashboard/Help-center/FAQ";
import InYourHomeSlider from "../components/Home/Sections/InYourHomeSlider";

function ProductDetailsPage({ footerRef }) {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { t } = useTranslation();
  const dispatch = useDispatch();

  /* =========================
     LOCAL STATE
  ========================= */

  const [quantity, setQuantity] = useState(1);

  const [currentSku, setCurrentSku] =
    useState(null);

  const [similarProducts, setSimilarProducts] =
    useState([]);

  const [
    similarProductsLoading,
    setSimilarProductsLoading,
  ] = useState(false);

  const [
    maxOrderWorning,
    setMaxOrderWorning,
  ] = useState(false);

  const [isActive, setIsActive] = useState(1);

  const [
    isPopUpShippingOpen,
    setIsPopUpShippingOpen,
  ] = useState(false);

  const [
    shippingMethodIndex,
    setShippingMethodIndex,
  ] = useState(0);

  const [tryAgain, setTryAgain] =
    useState(false);

  /* =========================
     REDUX
  ========================= */

  const isOpen = useSelector(
    (state) => state.cart.isOpen
  );

  const cartItems = useSelector(
    (state) => state.cart.cartItems
  );

  const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );

  const productData = useSelector(
    (state) => state.product.productData
  );

  const hasError = useSelector(
    (state) => state.product.hasError
  );

  const isNotFound = useSelector(
    (state) => state.product.isNotFound
  );

  const isLoading = useSelector(
    (state) => state.product.isLoading
  );

  /* =========================
     SHIPPING DEFAULTS
  ========================= */

  const [shippingInfo, setShippingInfo] =
    useState(() => {
      const today = new Date();

      const defaultDate1 = new Date(today);
      const defaultDate2 = new Date(today);

      defaultDate1.setDate(
        defaultDate1.getDate() + 5
      );

      defaultDate2.setDate(
        defaultDate2.getDate() + 7
      );

      return {
        date1: defaultDate1.toDateString(),

        date2: defaultDate2.toDateString(),

        from: 5,

        to: 7,

        cost: 0,

        methodName: t(
          "purchaseOptions.free_Shipping"
        ),
      };
    });

  /* =========================
     LOAD PRODUCT
  ========================= */

  const mainSku = productData?.skuInfo?.[0];

  const price = Number(
    mainSku?.sellingPrice || 0
  );

  const viewedProductRef = useRef(null);

  useEffect(() => {
    if (!productData?.id) return;

    if (
      viewedProductRef.current === productData.id
    ) {
      return;
    }

    try {
      trackViewItem({
        productId: productData.id,

        name:
          productData?.name?.en || "Product",

        price,

        currency: selectedCurrency,

        category: productData.category,
      });

      viewedProductRef.current = productData.id;
    } catch (error) {
      console.error(
        "View item tracking failed",
        error
      );
    }
  }, [productData, price, selectedCurrency]);

  useEffect(() => {
    if (!slug) return;

    viewedProductRef.current = null;

    dispatch(getProductDetails(slug));

    return () => {
      dispatch(setProductDetails(null));
    };
  }, [dispatch, slug, tryAgain]);

  /* =========================
     RESET SCROLL
  ========================= */

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "auto",
    });

    setQuantity(1);
    setMaxOrderWorning(false);
  }, [slug]);

  /* =========================
     SKU CHANGE
  ========================= */

  useEffect(() => {
    setQuantity(1);
    setMaxOrderWorning(false);

    if (
      window.matchMedia(
        "(max-width: 768px)"
      ).matches
    ) {
      window.scrollTo({
        top: 0,
        behavior: "auto",
      });
    }
  }, [currentSku?.sku_attr]);

  /* =========================
     SIMILAR PRODUCTS
  ========================= */

  useEffect(() => {
    if (!productData?.category) return;

    let cancelled = false;

    const get_similar_products = async () => {
      setSimilarProductsLoading(true);

      try {
        const response = await ApiInstance.get(
          "product-search/",
          {
            params: {
              category:
                productData.category ||
                "table lamps",

              per_page: 6,
            },
          }
        );

        const products = Array.isArray(
          response.data?.results
        )
          ? response.data.results
          : [];

        if (!cancelled) {
          setSimilarProducts(
            products.filter(
              (product) =>
                product.id !== productData.id
            )
          );
        }
      } catch (error) {
        console.error(
          "Failed to get similar products:",
          error
        );

        if (!cancelled) {
          setSimilarProducts([]);
        }
      } finally {
        if (!cancelled) {
          setSimilarProductsLoading(false);
        }
      }
    };

    get_similar_products();

    return () => {
      cancelled = true;
    };
  }, [
    productData?.id,
    productData?.category,
  ]);

  /* =========================
     AVAILABLE STOCK
  ========================= */

  const getRemainingStock = (
    selectedSku,
    productId
  ) => {
    if (!selectedSku?.sku_attr) return 0;

    const stock = Number(
      selectedSku.available_stock ?? 0
    );

    if (
      !Number.isFinite(stock) ||
      stock < 1
    ) {
      return 0;
    }

    /* Count normal and bundle products */

    const existingQuantity = cartItems
      .filter(
        (item) =>
          String(item.id) ===
            String(productId) &&
          String(item.selectedSku?.sku_attr) ===
            String(selectedSku.sku_attr)
      )
      .reduce(
        (total, item) =>
          total + Number(item.quantity || 0),
        0
      );

    return Math.max(
      0,
      stock - existingQuantity
    );
  };

  /* =========================
     QUANTITY
  ========================= */

  const addQuantity = () => {
    const remainingStock = getRemainingStock(
      currentSku,
      productData?.id
    );

    if (quantity >= remainingStock) {
      setMaxOrderWorning(true);
      return;
    }

    setQuantity((previous) => previous + 1);

    setMaxOrderWorning(false);
  };

  const subtractQuantity = () => {
    if (quantity <= 1) return;

    setQuantity((previous) => previous - 1);

    setMaxOrderWorning(false);
  };

  /* =========================
     SHIPPING
  ========================= */

  const checkboxChange = (item, index) => {
    const from = Number(item?.from || 5);
    const to = Number(item?.to || 7);

    const start = new Date();

    const deliveryFrom = new Date(start);
    const deliveryTo = new Date(start);

    deliveryFrom.setDate(
      deliveryFrom.getDate() + from
    );

    deliveryTo.setDate(
      deliveryTo.getDate() + to
    );

    setShippingInfo({
      date1: deliveryFrom.toDateString(),

      date2: deliveryTo.toDateString(),

      from,

      to,

      cost: Number(item?.cost || 0),

      methodName:
        item?.methodName ||
        t("purchaseOptions.free_Shipping"),

      ...(item?.methodId != null
        ? { methodId: item.methodId }
        : {}),

      ...(item?.country != null
        ? { country: item.country }
        : {}),
    });

    setShippingMethodIndex(index);

    setIsPopUpShippingOpen(false);
  };

  /* =========================
     RESOLVE CURRENT SKU
  ========================= */

  const resolveSku = (selectedSku) => {
    if (!selectedSku?.sku_attr) {
      return null;
    }

    const variants = productData?.skuInfo;

    if (!Array.isArray(variants)) {
      return null;
    }

    return (
      variants.find(
        (sku) =>
          String(sku.sku_attr) ===
          String(selectedSku.sku_attr)
      ) || null
    );
  };

  /* =========================
     SAFE ANALYTICS
  ========================= */

  
const trackCartItem = (item) => {
  try {
    trackAddToCart({
      productId: item.id,

      name:
        typeof item.name === "string"
          ? item.name
          : item.name?.en || "Product",

      price: Number(item.price),

      quantity: Number(item.quantity),

      currency: selectedCurrency,
    });
  } catch (error) {
    console.error("Add to cart tracking failed", error);
  }
};

/* =====================================================
   ADD NORMAL PRODUCT TO CART
===================================================== */

const add_item_to_cart = (
  selectedSku,
  productId,
  shipping,
  name,
  requestedQuantity = quantity
) => {
  if (
    !productData?.id ||
    String(productData.id) !== String(productId)
  ) {
    return false;
  }

  /*
    Inventory is managed at SKU level.
    Do not block available variants using productData.in_stock.
  */

  const resolvedSku = resolveSku(selectedSku);

  if (!resolvedSku) return false;

  const itemQuantity = Number(requestedQuantity);
  const itemPrice = Number(resolvedSku.sellingPrice);

  /* Validate price and quantity */

  if (
    !Number.isInteger(itemQuantity) ||
    itemQuantity < 1 ||
    !Number.isFinite(itemPrice) ||
    itemPrice <= 0
  ) {
    return false;
  }

  /* Prepare normal product */

  const cartItem = {
    id: productId,

    selectedSku: resolvedSku,

    name: name || productData.name,

    available_shipping:
      shipping || shippingInfo,

    quantity: itemQuantity,

    price: roundPrice(itemPrice),

    subtotal: roundPrice(
      roundPrice(itemPrice) * itemQuantity
    ),
  };

  /* Validate shared inventory */

  const hasEnoughStock = canIncreaseCartItems(
    cartItems,
    [cartItem]
  );

  if (!hasEnoughStock) {
    setMaxOrderWorning(true);
    return false;
  }

  /*
    Redux automatically merges identical normal
    products while keeping bundle items separate.
  */

  dispatch(addToCart(cartItem));

  dispatch(setIsCartOpen(true));

  setMaxOrderWorning(false);

  /* One AddToCart event */

  trackCartItem(cartItem);

  return true;
};

/* =====================================================
   ADD BUNDLE OFFER TO CART
===================================================== */

const add_bundle_to_cart = (
  selectedSkus,
  offerId
) => {
  try {
    if (
      !productData?.id ||
      !productData?.bundle_offers?.enabled
    ) {
      return false;
    }

    if (
      !Array.isArray(selectedSkus) ||
      selectedSkus.length < 2
    ) {
      return false;
    }

    const offers =
      productData.bundle_offers.offers;

    if (!Array.isArray(offers)) {
      return false;
    }

    /* Find configured offer */

    const offer = offers.find(
      (item) =>
        String(item.id) === String(offerId)
    );

    if (!offer) return false;

    const offerQuantity = Number(offer.quantity);

    const discountPercentage = Number(
      offer.discount_percentage
    );

    const discountType = offer.discount_type;

    /* Validate configured offer */

    if (
      !Number.isInteger(offerQuantity) ||
      offerQuantity < 2 ||
      selectedSkus.length !== offerQuantity ||
      !Number.isFinite(discountPercentage) ||
      discountPercentage <= 0 ||
      discountPercentage > 100 ||
      ![
        "additional_items",
        "all_items",
      ].includes(discountType)
    ) {
      return false;
    }

    /* Resolve all selected variants */

    const resolvedSkus = selectedSkus.map(
      (sku) => resolveSku(sku)
    );

    const hasInvalidSku = resolvedSkus.some(
      (sku) =>
        !sku ||
        !Number.isFinite(Number(sku.sellingPrice)) ||
        Number(sku.sellingPrice) <= 0
    );

    if (hasInvalidSku) return false;

    /* Calculate bundle pricing */

    const bundle = calculateBundle(
      resolvedSkus,
      discountPercentage,
      discountType
    );

    if (
      !Array.isArray(bundle?.items) ||
      bundle.items.length !== offerQuantity
    ) {
      return false;
    }

    /* Generate unique bundle identifier */

    const bundleId =
      globalThis.crypto?.randomUUID?.() ||
      `bundle-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 11)}`;

    /* Prepare cart items */

    const items = bundle.items.map(
      (item, index) => ({
        id: productData.id,

        name: productData.name,

        selectedSku: item.selectedSku,

        available_shipping: shippingInfo,

        quantity: 1,

        price: roundPrice(Number(item.price)),

        subtotal: roundPrice(Number(item.price)),

        originalPrice: roundPrice(
          Number(item.originalPrice)
        ),

        bundleId,

        bundleOfferId: offer.id,

        bundlePosition: index,

        isBundle: true,
      })
    );

    /* Validate calculated prices */

    const hasInvalidPrice = items.some(
      (item) =>
        !Number.isFinite(item.price) ||
        item.price < 0 ||
        !Number.isFinite(item.originalPrice) ||
        item.originalPrice < item.price
    );

    if (hasInvalidPrice) return false;

    /*
      Validate SKU stock, including normal products
      and bundle products already in the cart.
    */

    const hasEnoughStock = canIncreaseCartItems(
      cartItems,
      items
    );

    if (!hasEnoughStock) {
      setMaxOrderWorning(true);
      return false;
    }

    /*
      Redux merges identical bundles automatically.
      Different bundle selections remain separate.
    */

    dispatch(addBundleToCart(items));

    dispatch(setIsCartOpen(true));

    setMaxOrderWorning(false);

    /* =================================================
       BUNDLE ANALYTICS

       One AddToCart event for the entire bundle.
    ================================================= */

    try {
      const analyticsItems = items.map((item) => ({
        productId: item.id,

        name:
          typeof item.name === "string"
            ? item.name
            : item.name?.en || "Product",

        price: Number(item.price),

        quantity: Number(item.quantity),
      }));

      const bundleTotal = roundPrice(
        analyticsItems.reduce(
          (total, item) =>
            total + item.price * item.quantity,
          0
        )
      );

      trackAddToCart({
        productId: productData.id,

        name:
          typeof productData.name === "string"
            ? productData.name
            : productData.name?.en || "Product Bundle",

        price: bundleTotal,

        quantity: 1,

        currency: selectedCurrency,

        items: analyticsItems,

        value: bundleTotal,
      });
    } catch (error) {
      console.error(
        "Bundle add to cart tracking failed",
        error
      );
    }

    return true;
  } catch (error) {
    console.error(
      "Failed to add bundle to cart",
      error
    );

    return false;
  }
};

/* =====================================================
   BUY NOW
===================================================== */

const buy_Now_item = (
  selectedSku,
  productId,
  shipping,
  name
) => {
  if (
    !productData?.id ||
    String(productData.id) !== String(productId)
  ) {
    return false;
  }

  const resolvedSku = resolveSku(selectedSku);

  if (!resolvedSku) return false;

  const itemPrice = Number(resolvedSku.sellingPrice);

  const itemQuantity = Number(quantity);

  if (
    !Number.isFinite(itemPrice) ||
    itemPrice <= 0 ||
    !Number.isInteger(itemQuantity) ||
    itemQuantity < 1
  ) {
    return false;
  }

  const cartItem = {
    id: productId,

    selectedSku: resolvedSku,

    name: name || productData.name,

    available_shipping:
      shipping || shippingInfo,

    quantity: itemQuantity,

    price: roundPrice(itemPrice),

    subtotal: roundPrice(
      roundPrice(itemPrice) * itemQuantity
    ),
  };

  /*
    Preserve existing Buy Now behavior.

    Buy Now replaces the current cart,
    so validate against an empty cart.
  */

  const hasEnoughStock = canIncreaseCartItems(
    [],
    [cartItem]
  );

  if (!hasEnoughStock) {
    setMaxOrderWorning(true);
    return false;
  }

  dispatch(buyNowItem(cartItem));

  dispatch(setIsCartOpen(false));

  setMaxOrderWorning(false);

  /* Track checkout initiation */

  try {
    trackBeginCheckout({
      items: [
        {
          productId,

          name:
            typeof cartItem.name === "string"
              ? cartItem.name
              : cartItem.name?.en || "Product",

          price: cartItem.price,

          quantity: cartItem.quantity,
        },
      ],

      currency: selectedCurrency,
    });
  } catch (error) {
    console.error(
      "Checkout tracking failed",
      error
    );
  }

  navigate("/checkout");

  return true;
};


  /* =========================
     CLOSE CART
  ========================= */

  const onClose = () => {
    dispatch(setIsCartOpen(false));
  };

  /* =========================
     PAGE STATES
  ========================= */

  if (isNotFound) {
    return <PageNoteFound />;
  }

  if (hasError) {
    return (
      <ErrorPage>
        <ErrorCard>
          <ErrorTitle>
            {t("common.error")}
          </ErrorTitle>

          <RetryButton
            type="button"
            onClick={() =>
              setTryAgain((previous) => !previous)
            }
          >
            {t("common.tryAgain")}
          </RetryButton>
        </ErrorCard>
      </ErrorPage>
    );
  }

  /* =========================
     SUCCESS
  ========================= */

  return (
    <Page>
      {isLoading || !productData ? (
        <ProductDetailsSkeleton />
      ) : (
        <>
          <SlideOutShoppingCart
            isOpen={isOpen}
            onClose={onClose}
          />

          <SEO
            title={
              productData?.name?.en ||
              "Luxury Lamp"
            }
            description={
              productData?.description?.en
            }
            canonical={`/Home/${slug}`}
            image={
              productData?.multimediaInfo
                ?.main_image
            }
            productData={productData}
          />

          <ProductSection>
            <ProductLayout
              setIsActive={setIsActive}

              quantity={quantity}

              shippingInfo={shippingInfo}

              checkboxChange={checkboxChange}

              currentSku={currentSku}

              setCurrentSku={setCurrentSku}

              setShippingInfo={setShippingInfo}

              addQuantity={addQuantity}

              subtractQuantity={subtractQuantity}

              maxOrderWorning={maxOrderWorning}

              setMaxOrderWorning={
                setMaxOrderWorning
              }

              add_item_to_cart={
                add_item_to_cart
              }

              add_bundle_to_cart={
                add_bundle_to_cart
              }

              buy_Now_item={buy_Now_item}

              setIsPopUpShoppingOpen={
                setIsPopUpShippingOpen
              }

              isPopUpShoppingOpen={
                isPopUpShippingOpen
              }

              shippingMethodIndex={
                shippingMethodIndex
              }

              footerRef={footerRef}
            />
          </ProductSection>

          <AboutSection>
            <AboutProductLayout
              isActive={isActive}
              setIsActive={setIsActive}
            />
          </AboutSection>
<InYourHomeSlider/>
          <div
            style={{
              background: "#ffffff",
            }}
          >
            <FAQ />
          </div>

          {isPopUpShippingOpen && (
            <PopUpShoppingMethod
              setIsPopUpShippingOpen={
                setIsPopUpShippingOpen
              }

              isPopUpShippingOpen={
                isPopUpShippingOpen
              }

              checkboxChange={
                checkboxChange
              }

              shippingMethodIndex={
                shippingMethodIndex
              }

              shippingInfo={shippingInfo}
            />
          )}

          <NewArrival
            products={similarProducts}
            isLoading={similarProductsLoading}
            name="mayAlsoLike"
            isAuto={false}
          />
        </>
      )}
    </Page>
  );
}

export default ProductDetailsPage;

/* =====================================================
   PAGE
===================================================== */

const Page = styled.main`
  width: 100%;
  min-height: 100vh;

  background: #f6f3ed;

  overflow-x: clip;
`;

/* =====================================================
   PRODUCT
===================================================== */

const ProductSection = styled.section`
  width: 100%;
  min-height: 600px;

  box-sizing: border-box;
`;

/* =====================================================
   ABOUT
===================================================== */

const AboutSection = styled.section`
  width: min(100% - 48px, 1640px);

  margin: 30px auto 0;

  @media (max-width: 1100px) {
    width: min(100% - 32px, 900px);
  }

  @media (max-width: 600px) {
    width: calc(100% - 24px);

    margin-top: 15px;
  }
`;

/* =====================================================
   ERROR
===================================================== */

const ErrorPage = styled.div`
  width: 100%;
  min-height: 70vh;

  display: flex;
  align-items: center;
  justify-content: center;
`;

const ErrorCard = styled.div`
  width: min(100%, 280px);

  padding: 45px 30px;

  text-align: center;

  border: 1px solid #e8e2d9;

  background: #faf9f7;
`;

const ErrorTitle = styled.div`
  margin-bottom: 20px;

  font-size: 15px;
  letter-spacing: 0.08em;

  text-transform: uppercase;

  color: #555;
`;

const RetryButton = styled.button`
  border: 1px solid #1c1c1c;

  background: #1c1c1c;

  color: #ffffff;

  padding: 12px 25px;

  font-family: inherit;

  font-size: 13px;

  letter-spacing: 0.04em;

  cursor: pointer;

  transition:
    background 0.25s ease,
    color 0.25s ease;

  &:hover {
    background: transparent;
    color: #1c1c1c;
  }
`;
