import { useState } from "react";
import styled from "styled-components";
import CloseIcon from "@mui/icons-material/Close";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import { bulkCreateRatings } from "../../utilis/bulkRatings"

const BulkRatingsModal = ({ product, onClose }) => {
  const [jsonInput, setJsonInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  let ratingCount = 0;

  try {
    const parsed = JSON.parse(jsonInput);
    if (Array.isArray(parsed)) ratingCount = parsed.length;
  } catch {}

  const handleSubmit = async () => {
    setMessage(null);

    let ratings;

    try {
      ratings = JSON.parse(jsonInput);

      if (!Array.isArray(ratings) || !ratings.length) {
        throw new Error("Please provide a valid JSON array.");
      }

      ratings.forEach((rating, index) => {
        if (
          !Number.isInteger(Number(rating.stars)) ||
          Number(rating.stars) < 1 ||
          Number(rating.stars) > 5 ||
          !rating.review ||
          typeof rating.review !== "object" ||
          !rating.user ||
          typeof rating.user !== "object" ||
          !rating.created_at
        ) {
          throw new Error(`Invalid rating at position ${index + 1}.`);
        }
      });

    } catch (error) {
      setMessage({ type: "error", text: error.message });
      return;
    }

    try {
      setLoading(true);

      // Automatically associate every rating with this product.
      const productRatings = ratings.map((rating) => ({
        ...rating,
        product: product.id,
      }));

      const result = await bulkCreateRatings(productRatings);

      setMessage({
        type: "success",
        text: `${result.created} ratings imported successfully.`,
      });

      setJsonInput("");

    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.error ||
          "Unable to import ratings.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Overlay onClick={onClose}>
      <Modal onClick={(e) => e.stopPropagation()}>

        <Header>
          <div className="heading">
            <span className="eyebrow">PRODUCT MANAGEMENT</span>
            <h2>Bulk ratings import</h2>
            <p>Import multiple ratings for this product.</p>
          </div>

          <button className="close" onClick={onClose}>
            <CloseIcon />
          </button>
        </Header>

        <ProductInfo>
          <div className="product-icon">
            <RateReviewOutlinedIcon />
          </div>

          <div>
            <span>SELECTED PRODUCT</span>
            <strong>
              {product.name?.en || "Unnamed product"}
            </strong>
            <small>Product ID: {product.id}</small>
          </div>
        </ProductInfo>

        <div className="input-heading">
          <label>Ratings JSON</label>
          <span>{ratingCount} ratings detected</span>
        </div>

        <textarea
          value={jsonInput}
          onChange={(e) => {
            setJsonInput(e.target.value);
            setMessage(null);
          }}
          placeholder={`Paste your complete JSON array here...

[
  {
    "stars": 5,
    "review": { "en": "..." },
    "user": {
      "firstName": "...",
      "lastName": "...",
      "country": "...",
      "countryCode": "..."
    },
    "created_at": "2026-04-18"
  }
]`}
          spellCheck={false}
        />

        <Footer>
          <span>
            All ratings will be assigned to product #{product.id}.
          </span>

          <button
            onClick={handleSubmit}
            disabled={loading || !jsonInput.trim()}
          >
            {loading ? "Importing..." : "Import Ratings"}
          </button>
        </Footer>

        {message && (
          <Message $type={message.type}>
            {message.text}
          </Message>
        )}

      </Modal>
    </Overlay>
  );
};

export default BulkRatingsModal;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 15, 15, 0.5);
  backdrop-filter: blur(4px);
`;

const Modal = styled.div`
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  background: #fff;
  border: 1px solid #eae7e1;
  border-radius: 12px;
  box-shadow: 0 24px 80px rgba(0,0,0,.15);

  textarea {
    width: 100%;
    min-height: 280px;
    resize: vertical;
    padding: 15px;
    border: 1px solid #e7e4de;
    border-radius: 8px;
    outline: none;
    background: #faf9f7;
    color: #292824;
    font-family: monospace;
    font-size: 13px;
    line-height: 1.6;

    &:focus {
      border-color: #9c8b70;
      background: #fff;
    }
  }

  @media (max-width: 550px) {
    padding: 18px;
    textarea {
      min-height: 220px;
    }
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 22px;

  .eyebrow {
    color: #a18b6c;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.2px;
  }

  h2 {
    margin: 8px 0 6px;
    color: #202020;
    font-size: 22px;
  }

  p {
    margin: 0;
    color: #888;
    font-size: 13px;
  }

  .close {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    border: 1px solid #eee;
    border-radius: 7px;
    background: white;
    color: #777;
    cursor: pointer;
  }
`;

const ProductInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 14px;
  margin-bottom: 22px;
  background: #f8f7f4;
  border: 1px solid #eeece7;
  border-radius: 8px;

  .product-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 8px;
    background: #eee9df;
    color: #8d795d;
  }

  div:last-child {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  span, small {
    color: #999;
    font-size: 10px;
  }

  strong {
    color: #292929;
    font-size: 13px;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-top: 16px;

  span {
    color: #888;
    font-size: 11px;
  }

  button {
    padding: 12px 19px;
    border: 1px solid #1d1c1a;
    border-radius: 7px;
    background: #1d1c1a;
    color: white;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;

    &:disabled {
      opacity: .5;
      cursor: not-allowed;
    }
  }

  @media (max-width: 550px) {
    align-items: stretch;
    flex-direction: column;

    button {
      width: 100%;
    }
  }
`;

const Message = styled.div`
  margin-top: 16px;
  padding: 12px;
  border-radius: 6px;
  background: ${({ $type }) =>
    $type === "success" ? "#edf7ef" : "#fff0ef"};
  color: ${({ $type }) =>
    $type === "success" ? "#26733b" : "#b42318"};
  font-size: 13px;
`;