
import React from "react";
import styled from "styled-components";
import { motion, AnimatePresence } from "framer-motion";
import { ClickAwayListener } from "@mui/base";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CloseIcon from "@mui/icons-material/Close";

const FALLBACK_IMAGE =
  "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1786734712/ChatGPT_Image_Aug_14_2026_09_11_32_PM_lok4wr.png";

const ACCENT = "#A88A62";

export default function ReviewImagePopup({ rate, selected, setSelected }) {
  const isOpen =
    selected?.index != null &&
    rate?.id != null &&
    rate.id === selected.id;

  const images = imagesForReview(rate);
  const currentIndex = Math.max(
    0,
    Math.min(selected?.index ?? 0, images.length - 1)
  );

  const currentImage = images[currentIndex] || FALLBACK_IMAGE;
  const rating = getRating(rate);

  const handleClose = () => {
    setSelected({ index: null, id: null });
  };

  const handleImageChange = (direction) => {
    if (images.length <= 1) return;

    const nextIndex =
      (currentIndex + direction + images.length) % images.length;

    setSelected({ ...selected, index: nextIndex });
  };

  const handleThumbnailClick = (index) => {
    setSelected({ ...selected, index });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Overlay
          key="review-image-popup"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <ClickAwayListener onClickAway={handleClose}>
            <PopupContainer
              as={motion.div}
              initial={{ opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.985 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(event) => event.stopPropagation()}
            >
              <Header>
                <HeaderLabel>Customer review</HeaderLabel>

                <CloseButton
                  type="button"
                  onClick={handleClose}
                  aria-label="Close review"
                >
                  <CloseIcon />
                </CloseButton>
              </Header>

              <Content>
                <Gallery>
                  <MainImageWrapper>
                    <MainImage
                      key={currentImage}
                      src={currentImage}
                      alt="Customer review"
                    />

                    {images.length > 1 && (
                      <>
                        <NavButtonLeft
                          type="button"
                          onClick={() => handleImageChange(-1)}
                          aria-label="Previous image"
                        >
                          <ArrowBackIcon />
                        </NavButtonLeft>

                        <NavButtonRight
                          type="button"
                          onClick={() => handleImageChange(1)}
                          aria-label="Next image"
                        >
                          <ArrowForwardIcon />
                        </NavButtonRight>

                        <ImageCounter>
                          {String(currentIndex + 1).padStart(2, "0")}
                          <CounterDivider />
                          {String(images.length).padStart(2, "0")}
                        </ImageCounter>
                      </>
                    )}
                  </MainImageWrapper>

                  {images.length > 1 && (
                    <ThumbColumn>
                      {images.map((img, index) => (
                        <Thumb
                          key={`${img}-${index}`}
                          src={img}
                          alt={`Review image ${index + 1}`}
                          active={index === currentIndex}
                          onClick={() => handleThumbnailClick(index)}
                          loading="lazy"
                          aria-label={`View image ${index + 1}`}
                        />
                      ))}
                    </ThumbColumn>
                  )}
                </Gallery>

                <ReviewInfo>
                  <ReviewDetails>
                    <Stars
                      aria-label={`Rating: ${rating} out of 5`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} $active={star <= rating}>
                          ★
                        </Star>
                      ))}

                      <RatingNumber>{rating.toFixed(1)}</RatingNumber>
                    </Stars>

                    {rate.review?.text && (
                      <ReviewText>{rate.review.text}</ReviewText>
                    )}

                    {rate.review?.color && (
                      <ColorDetail>
                        <InfoLabel>Color</InfoLabel>
                        <span>{rate.review.color}</span>
                      </ColorDetail>
                    )}
                  </ReviewDetails>

                  <CustomerDetails>
                    <CustomerName>
                      {getCustomerName(rate)}
                    </CustomerName>

                    <ReviewDate>
                      {formatReviewDate(rate.created_at)}
                    </ReviewDate>
                  </CustomerDetails>
                </ReviewInfo>
              </Content>
            </PopupContainer>
          </ClickAwayListener>
        </Overlay>
      )}
    </AnimatePresence>
  );
}

/* -------------------- Helper Functions -------------------- */

function imagesForReview(rate) {
  const images = rate?.review?.images;

  if (Array.isArray(images)) {
    const validImages = images.filter(
      (image) => typeof image === "string" && image.trim() !== ""
    );

    if (validImages.length > 0) return validImages;
  }

  return [FALLBACK_IMAGE];
}

function getRating(rate) {
  const rating = Number(rate?.stars ?? rate?.rating ?? 0);

  if (!Number.isFinite(rating)) return 0;

  return Math.max(0, Math.min(5, rating));
}

function getCustomerName(rate) {
  const firstName = rate?.user?.firstName?.trim() || "";
  const lastName = rate?.user?.lastName?.trim().slice(0, 1) || "";

  return [firstName, lastName].filter(Boolean).join(" ") || "Customer";
}

function formatReviewDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/* -------------------- Styled Components -------------------- */

export const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(20, 19, 17, 0.76);
  backdrop-filter: blur(7px);

  @media (max-width: 600px) {
    padding: 10px;
  }
`;

export const PopupContainer = styled.div`
  width: min(1120px, 100%);
  height: min(760px, 88vh);
  height: min(760px, 88dvh);
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f9f8f5;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 5px;
  box-shadow: 0 30px 100px rgba(0, 0, 0, 0.32);

  @media (max-width: 768px) {
    width: 100%;
    height: min(850px, 92dvh);
    border-radius: 4px;
  }
`;

export const Header = styled.div`
  position: relative;
  z-index: 2;
  flex: 0 0 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  background: #f9f8f5;
  border-bottom: 1px solid #eae7e0;
`;

const HeaderLabel = styled.span`
  color: #777168;
  font-family: "Noto Sans", sans-serif;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
`;

export const CloseButton = styled.button`
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: #565149;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;

  svg {
    font-size: 20px;
  }

  &:hover {
    color: #171613;
    background: #eeece6;
  }

  &:focus-visible {
    outline: 2px solid ${ACCENT};
    outline-offset: 2px;
  }
`;

export const Content = styled.div`
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  overflow: hidden;

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr) 265px;
  }

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(220px, 1fr) auto;
    overflow-y: auto;
  }
`;

const Gallery = styled.div`
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #f0eee9;
  overflow: hidden;
`;

export const MainImageWrapper = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  overflow: hidden;
  background: #f0eee9;

  @media (max-width: 768px) {
    padding: 18px;
  }

  @media (max-width: 480px) {
    padding: 10px;
  }
`;

export const MainImage = styled.img`
  display: block;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  object-fit: contain;
  animation: imageReveal 0.35s ease both;

  @keyframes imageReveal {
    from {
      opacity: 0;
      transform: scale(0.99);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

export const ThumbColumn = styled.div`
  flex: 0 0 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 13px 20px;
  overflow-x: auto;
  background: #f9f8f5;
  border-top: 1px solid #e6e2da;
  scrollbar-width: thin;
  scrollbar-color: #c9c1b4 transparent;

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #c9c1b4;
    border-radius: 10px;
  }

  @media (max-width: 768px) {
    padding: 11px 14px;
  }
`;

export const Thumb = styled.img`
  display: block;
  flex: 0 0 58px;
  width: 58px;
  height: 58px;
  object-fit: cover;
  cursor: pointer;
  border: 1px solid
    ${({ active }) => (active ? ACCENT : "#e4e0d8")};
  padding: ${({ active }) => (active ? "2px" : "0")};
  background: #fff;
  opacity: ${({ active }) => (active ? 1 : 0.68)};
  transition: opacity 0.2s ease, border-color 0.2s ease;

  &:hover {
    opacity: 1;
  }

  &:focus-visible {
    outline: 2px solid ${ACCENT};
    outline-offset: 3px;
  }

  @media (max-width: 480px) {
    flex-basis: 52px;
    width: 52px;
    height: 52px;
  }
`;

export const NavButton = styled.button`
  position: absolute;
  z-index: 2;
  top: 50%;
  transform: translateY(-50%);
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: #292722;
  background: rgba(249, 248, 245, 0.94);
  border: 1px solid rgba(80, 72, 60, 0.12);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.08);
  transition: background 0.2s ease, transform 0.2s ease;

  svg {
    font-size: 20px;
  }

  &:hover {
    background: #fff;
    transform: translateY(-50%) scale(1.05);
  }

  &:focus-visible {
    outline: 2px solid ${ACCENT};
    outline-offset: 3px;
  }

  @media (max-width: 480px) {
    width: 36px;
    height: 36px;
  }
`;

export const NavButtonLeft = styled(NavButton)`
  left: 18px;

  @media (max-width: 480px) {
    left: 8px;
  }
`;

export const NavButtonRight = styled(NavButton)`
  right: 18px;

  @media (max-width: 480px) {
    right: 8px;
  }
`;

const ImageCounter = styled.div`
  position: absolute;
  right: 22px;
  bottom: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  color: #fff;
  background: rgba(29, 28, 26, 0.68);
  font-family: "Noto Sans", sans-serif;
  font-size: 10px;
  letter-spacing: 1px;
  font-variant-numeric: tabular-nums;

  @media (max-width: 768px) {
    right: 14px;
    bottom: 14px;
  }
`;

const CounterDivider = styled.span`
  width: 13px;
  height: 1px;
  background: rgba(255, 255, 255, 0.6);
`;

export const ReviewInfo = styled.div`
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 34px 26px 26px;
  background: #fbfaf7;
  border-left: 1px solid #eae7e0;
  overflow-y: auto;
  overscroll-behavior: contain;

  @media (max-width: 900px) {
    padding: 28px 20px 22px;
  }

  @media (max-width: 768px) {
    min-height: 190px;
    padding: 20px 20px 18px;
    border-left: none;
    border-top: 1px solid #eae7e0;
    overflow: visible;
  }

  @media (max-width: 480px) {
    padding: 18px 16px;
  }
`;

const ReviewDetails = styled.div`
  min-width: 0;
`;

export const Stars = styled.div`
  display: flex;
  align-items: center;
  gap: 3px;
  margin-bottom: 25px;
  line-height: 1;
`;

const Star = styled.span`
  color: ${({ $active }) => ($active ? ACCENT : "#e3dfd7")};
  font-size: 17px;
`;

const RatingNumber = styled.span`
  margin-left: 8px;
  color: #777168;
  font-family: "Noto Sans", sans-serif;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
`;

export const ReviewText = styled.p`
  margin: 0;
  color: #302e29;
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 23px;
  font-weight: 500;
  line-height: 1.42;
  overflow-wrap: anywhere;
  white-space: pre-wrap;

  @media (max-width: 900px) {
    font-size: 21px;
  }

  @media (max-width: 768px) {
    font-size: 20px;
  }

  @media (max-width: 480px) {
    font-size: 19px;
  }
`;

const ColorDetail = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 26px;
  padding-top: 17px;
  border-top: 1px solid #eae7e0;

  span {
    color: #504b43;
    font-family: "Noto Sans", sans-serif;
    font-size: 12px;
    line-height: 1.6;
  }
`;

const InfoLabel = styled.span`
  color: #91897e;
  font-family: "Noto Sans", sans-serif;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 1.2px;
  text-transform: uppercase;
`;

const CustomerDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 32px;
  padding-top: 18px;
  border-top: 1px solid #eae7e0;
`;

const CustomerName = styled.span`
  color: #292722;
  font-family: "Cormorant Garamond", Georgia, serif;
  font-size: 19px;
  font-weight: 600;
  text-transform: capitalize;
`;

const ReviewDate = styled.span`
  color: #918b81;
  font-family: "Noto Sans", sans-serif;
  font-size: 10px;
  letter-spacing: 0.2px;
`;

export const SmallText = styled.div`
  margin-bottom: 8px;
  color: #77736b;
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
`;
