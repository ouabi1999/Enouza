
import React, {
  useContext,
  useState,
  useEffect,
  forwardRef,
  useImperativeHandle,
} from "react";

import styled from "styled-components";
import Radio from "@mui/material/Radio";
import { useSelector } from "react-redux";

import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";

import { FormContext } from "../../../pages/CheckoutPage";
import { OrderContext } from "../../../App";
import CurrencyPrice from "../../../../common/CurrencyPrice";
import { trackAddShippingInfo } from "../../../utilis/analytics";

/* DEFAULT SHIPPING METHOD */

const DEFAULT_SHIPPING_METHODS = [
  {
    methodName: "Standard Shipping",
    cost: 0,
    from: 3,
    to: 5,
  },
];

const Shipping = forwardRef(({ t }, ref) => {

  /* CONTEXT */

  const { setActiveStepIndex, total } = useContext(FormContext);

  const { formData, setFormData } = useContext(OrderContext);

  /* REDUX */

  const selectedCurrency = useSelector(
    (state) => state.currency.selectedCurrency
  );

  const productData =
    useSelector((state) => state.product.productData) || {};

  /* SHIPPING METHODS */

  const shippingMethods =
    productData?.available_shipping?.length > 0
      ? productData.available_shipping
      : DEFAULT_SHIPPING_METHODS;

  /* SELECTED SHIPPING METHOD */

  const [selectedShippingIndex, setSelectedShippingIndex] =
    useState(() => {
      const savedIndex = shippingMethods.findIndex(
        (item) => item.methodName === formData?.shippingMethod
      );

      return savedIndex !== -1 ? savedIndex : 0;
    });

  const [inputRequired, setInputRequired] = useState(false);

  /* AUTOMATICALLY SELECT AND SAVE FIRST AVAILABLE METHOD */

  useEffect(() => {
    if (!shippingMethods.length) return;

    const savedIndex = shippingMethods.findIndex(
      (item) => item.methodName === formData?.shippingMethod
    );

    const selectedIndex = savedIndex !== -1 ? savedIndex : 0;
    const selectedMethod = shippingMethods[selectedIndex];

    if (!selectedMethod) return;

    setSelectedShippingIndex(selectedIndex);

    const shippingPrice = Number(selectedMethod.cost || 0);
    const deliveryTime = `${selectedMethod.from} - ${selectedMethod.to} Days`;

    setFormData((prev) => {
      if (
        prev.shippingMethod === selectedMethod.methodName &&
        Number(prev.shippingPrice) === shippingPrice &&
        prev.deliveryTime === deliveryTime
      ) {
        return prev;
      }

      return {
        ...prev,
        shippingMethod: selectedMethod.methodName,
        shippingPrice,
        deliveryTime,
      };
    });

  }, [shippingMethods, formData?.shippingMethod, setFormData]);

  /* SELECT SHIPPING METHOD */

  const selectShippingMethod = (item, index) => {
    setSelectedShippingIndex(index);
    setInputRequired(false);

    setFormData((prev) => ({
      ...prev,
      shippingMethod: item.methodName,
      shippingPrice: Number(item.cost || 0),
      deliveryTime: `${item.from} - ${item.to} Days`,
    }));
  };

  /* VALIDATION + NEXT STEP */

  const submitShipping = () => {

    const selectedMethod =
      shippingMethods[selectedShippingIndex] ||
      shippingMethods.find(
        (item) => item.methodName === formData?.shippingMethod
      ) ||
      shippingMethods[0];

    if (!selectedMethod) {
      setInputRequired(true);
      return false;
    }

    const shippingPrice = Number(selectedMethod.cost || 0);

    const deliveryTime =
      `${selectedMethod.from} - ${selectedMethod.to} Days`;

    const totalPrice = Math.round(
      (Number(total) + shippingPrice) * 100
    );

    /* SAVE SELECTED SHIPPING INFORMATION */

    setFormData((prev) => ({
      ...prev,
      shippingMethod: selectedMethod.methodName,
      shippingPrice,
      deliveryTime,
      totalPrice,
    }));

    setSelectedShippingIndex(
      shippingMethods.indexOf(selectedMethod)
    );

   /* =====================================================
   GA4 + META SHIPPING INFORMATION
===================================================== */

try {
  trackAddShippingInfo({
    currency: selectedCurrency,

    value: Number(totalPrice) / 100,

    shipping: Number(shippingPrice) / 100,

    items: (formData.cartItems || []).map((item) => ({
      productId:
        item?.selectedSku?.sku_attr ||
        item?.product_id ||
        item?.id,

      name:
        typeof item?.name === "string"
          ? item.name
          : item?.name?.en || "Luxury Lamp",

      price: Number(item?.price || 0),

      quantity: Number(item?.quantity || 1),
    })),
  });
} catch (error) {
  console.error(
    "Add shipping info tracking failed",
    error
  );
}

    setActiveStepIndex((prev) => prev + 1);

    return true;
  };

  /* EXPOSE SUBMIT FUNCTION */

  useImperativeHandle(ref, () => ({
    submitShipping,
  }));

  /* RENDER */

  return (
    <ShippingMethods>

      <div className="header">

        <div className="header-text">
          <h5>{t("common.selectShippingMethod")}</h5>
          <p>{t("common.shippingDescription")}</p>
        </div>

        <LocalShippingOutlinedIcon className="shipping-icon" />

      </div>

      <div className="methods-list">

        {shippingMethods.map((item, index) => {

          const isSelected = selectedShippingIndex === index;

          return (
            <label
              key={`${item.methodName}-${index}`}
              className={`shipping-option ${
                isSelected ? "selected" : ""
              }`}
            >

              <div className="shipping-info">

                <span className="method-name">
                  {item.methodName}
                </span>

                <span className="delivery-time">
                  <LocalShippingOutlinedIcon />
                  {item.from}–{item.to} {t("common.days")}
                </span>

              </div>

              <div className="shipping-price">

                <span className="price">
                  <CurrencyPrice
                    price={Number(item.cost || 0).toFixed(2)}
                  />
                </span>

                <Radio
                  checked={isSelected}
                  onChange={() =>
                    selectShippingMethod(item, index)
                  }
                  value={item.methodName}
                  name="shipping-method"
                  inputProps={{
                    "aria-label": item.methodName,
                  }}
                />

              </div>

            </label>
          );

        })}

      </div>

      {inputRequired && (
        <div className="validation-message" role="alert">
          {t("common.pleaseSelectShippingMethod")}
        </div>
      )}

    </ShippingMethods>
  );
});

export default Shipping;

/* STYLES */

const ShippingMethods = styled.div`

  width: 90%;
  max-width: 760px;
  box-sizing: border-box;

  background: #ffffff;
  border: 1px solid #e4ded4;

  padding: 28px;
  margin: 15px 0;

  /* HEADER */

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    padding-bottom: 20px;
    margin-bottom: 22px;

    border-bottom: 1px solid #e4ded4;
  }

  .header-text {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .header h5 {
    margin: 0;

    font-family: Georgia, serif;
    font-size: 17px;
    font-weight: 400;
    letter-spacing: 0.3px;

    color: #1d1c1a;
  }

  .header p {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: #817b72;
  }

  .shipping-icon {
    font-size: 26px;
    color: #b39a76;
  }

  /* SHIPPING OPTIONS */

  .methods-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .shipping-option {
    width: 100%;
    box-sizing: border-box;

    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;

    min-height: 82px;
    padding: 16px 18px;

    border: 1px solid #e4ded4;
    background: #ffffff;

    cursor: pointer;

    transition:
      border-color 0.2s ease,
      background 0.2s ease;

    &:hover {
      border-color: #b39a76;
    }

    &.selected {
      border-color: #b39a76;
      background: #f7f5f0;
    }
  }

  /* SHIPPING INFORMATION */

  .shipping-info {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .method-name {
    font-family: Georgia, serif;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.3px;
    color: #1d1c1a;
  }

  .delivery-time {
    display: flex;
    align-items: center;
    gap: 6px;

    font-size: 12px;
    color: #817b72;

    svg {
      font-size: 15px;
      color: #9a8d78;
    }
  }

  /* PRICE */

  .shipping-price {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .price {
    font-size: 13px;
    font-weight: 500;
    color: #3a332d;
    white-space: nowrap;
  }

  .MuiRadio-root {
    color: #b39a76;
    padding: 6px;
  }

  .MuiRadio-root.Mui-checked {
    color: #9d825e;
  }

  /* VALIDATION */

  .validation-message {
    margin-top: 16px;
    padding: 12px 14px;

    background: #f7f5f0;
    border-left: 2px solid #b39a76;

    font-size: 12px;
    color: #5a534a;
  }

  /* MOBILE */

  @media (max-width: 600px) {

    padding: 20px 15px;

    .header h5 {
      font-size: 15px;
    }

    .header p {
      font-size: 11px;
    }

    .shipping-option {
      min-height: 75px;
      padding: 12px;
    }

    .method-name {
      font-size: 13px;
    }

    .delivery-time {
      font-size: 11px;
    }

    .price {
      font-size: 12px;
    }

  }

`;
