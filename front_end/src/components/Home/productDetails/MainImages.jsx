import React, { useEffect, useRef, useState } from "react";

import { createPortal } from "react-dom";

import { AnimatePresence } from "motion/react";

import * as motion from "motion/react-client";

import styled from "styled-components";

import { useTranslation } from "react-i18next";

import FullscreenIcon from "@mui/icons-material/Fullscreen";

import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";

const slideVariants = {
  enter: (direction) => ({ x: direction > 0 ? "100%" : "-100%" }),
  center: { x: "0%" },
  exit: (direction) => ({ x: direction > 0 ? "-100%" : "100%" }),
};

const slideTransition = {
  type: "spring",
  stiffness: 280,
  damping: 32,
  mass: 0.8,
};

function MainImages(props) {

  const {

    currentSku,

    productData,

    picsDetailsIndex,

    selectPicsDetails,

    isPicsDetailsActive,

    isColorActive,

  } = props;

  const { t, i18n } = useTranslation();

  /*

    Arabic = RTL

    Everything else = LTR

  */

  const [isFullscreen, setIsFullscreen] = useState(false);
  const swipeStart = useRef(null);
  const [direction, setDirection] = useState(1);
  const visualDirection = i18n.dir() === "rtl" ? -direction : direction;

  const images =

    productData?.multimediaInfo?.image_urls || [];

  // Resolve the image from the selected SKU itself.
  // Do not depend on colorKey: any selected SKU attribute may carry the image.
  const selectedSkuImage =
    currentSku?.sku_image ||
    currentSku?.skuImage ||
    Object.values(currentSku?.attributes || {})
      .map((attribute) => attribute?.sku_image || attribute?.image)
      .find(Boolean) ||
    "";

  // Use the selected SKU's image without relying on colorKey.
  const showSelectedSkuImage = Boolean(isColorActive && selectedSkuImage);

  const activeImage = showSelectedSkuImage
    ? selectedSkuImage
    : isPicsDetailsActive
      ? images[picsDetailsIndex]
      : images[0];

  const currentIndex = showSelectedSkuImage
    ? 0
    : isPicsDetailsActive
      ? picsDetailsIndex
      : 0;

  /* =========================================================

     OPEN FULLSCREEN

  ========================================================= */

  const openFullscreen = () => {

    setIsFullscreen(true);

  };

  /* =========================================================

     CLOSE FULLSCREEN

  ========================================================= */

  const closeFullscreen = () => {

    setIsFullscreen(false);

  };

  /* =========================================================

     ESC KEY

  ========================================================= */

  useEffect(() => {

    if (!isFullscreen) return;

    const handleKeyDown = (event) => {

      if (event.key === "Escape") {

        closeFullscreen();

      }

      if (event.key === "ArrowLeft") {

        handlePrevious();

      }

      if (event.key === "ArrowRight") {

        handleNext();

      }

    };

    document.addEventListener("keydown", handleKeyDown);

    document.body.style.overflow = "hidden";

    return () => {

      document.removeEventListener("keydown", handleKeyDown);

      document.body.style.overflow = "";

    };

  }, [isFullscreen, currentIndex, images.length, selectPicsDetails]);

  /* =========================================================

     PREVIOUS

  ========================================================= */

  const handlePrevious = () => {

    if (!images.length) return;

    const previousIndex =

      currentIndex <= 0

        ? images.length - 1

        : currentIndex - 1;

    setDirection(-1);
    selectPicsDetails(previousIndex);

  };

  /* =========================================================

     NEXT

  ========================================================= */

  const handleNext = () => {

    if (!images.length) return;

    const nextIndex =

      currentIndex >= images.length - 1

        ? 0

        : currentIndex + 1;

    setDirection(1);
    selectPicsDetails(nextIndex);

  };

  const handleThumbnailSelect = (index) => {
    setDirection(index >= currentIndex ? 1 : -1);
    selectPicsDetails(index);
  };

  const handleTouchStart = (event) => {
    swipeStart.current = null;
    if (
      images.length < 2 ||
      event.touches.length !== 1 ||
      !window.matchMedia("(max-width: 768px)").matches
    ) return;

    const { clientX, clientY } = event.touches[0];
    swipeStart.current = { clientX, clientY };
  };

  const handleTouchEnd = (event) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || event.touches.length) return;

    const { clientX, clientY } = event.changedTouches[0];
    const distanceX = clientX - start.clientX;
    const distanceY = clientY - start.clientY;
    if (Math.abs(distanceX) < 40 || Math.abs(distanceX) <= Math.abs(distanceY)) return;

    const swipedTowardNext = i18n.dir() === "rtl" ? distanceX > 0 : distanceX < 0;
    if (swipedTowardNext) handleNext();
    else handlePrevious();
  };

  const handleTouchCancel = () => {
    swipeStart.current = null;
  };

  return (

    <>

      <Container>

        <Gallery>

          {/* =====================================================

              THUMBNAILS

          ===================================================== */}

          <ImageDetailsContainer>

            {images.map((img, index) => {

              const isActive =

                !showSelectedSkuImage &&

                picsDetailsIndex === index &&

                isPicsDetailsActive;

              return (

                <Thumbnail

                  key={`${img}-${index}`}

                  $active={isActive}

                  onClick={() =>

                    handleThumbnailSelect(index)

                  }

                  type="button"

                >

                  <img

                    src={img}

                    alt={`${productData?.name || "Product"} ${index + 1}`}

                    loading="lazy"

                    decoding="async"

                    width="58"

                    height="58"

                  />

                </Thumbnail>

              );

            })}

          </ImageDetailsContainer>

          {/* =====================================================

              MAIN IMAGE

          ===================================================== */}

          <ProductImg>
                {currentSku?.available_stock <= 0 && (
    <SoldOutBadge>
      {t("productInfo.soldOut", "Sold Out")}
    </SoldOutBadge>
  )}
            {/* =================================================

                CENTER IMAGE

            ================================================= */}

            <ImageViewport
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchCancel}
            >

              <NavigationButton

                $left

                type="button"

                onClick={handlePrevious}

                aria-label="Previous image"

              >

                <ChevronLeftIcon />

              </NavigationButton>

              <SlideTrack>
                <AnimatePresence initial={false} mode="sync" custom={visualDirection}>
                  {activeImage && (
                    <SlideFrame
                      key={activeImage}
                      custom={visualDirection}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={slideTransition}
                    >
                      <MainImage
                        src={activeImage}
                        alt={productData?.name || "Product"}
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                        width="1200"
                        height="1200"
                      />
                    </SlideFrame>
                  )}
                </AnimatePresence>
              </SlideTrack>

              <NavigationButton

                type="button"

                onClick={handleNext}

                aria-label="Next image"

              >

                <ChevronRightIcon />

              </NavigationButton>

            </ImageViewport>

            <ProgressContainer>

              <CurrentNumber>

                {String(currentIndex + 1).padStart(

                  2,

                  "0"

                )}

              </CurrentNumber>

              <ProgressTrack>

                <ProgressBar

                  $progress={

                    images.length

                      ? ((currentIndex + 1) /

                        images.length) *

                      100

                      : 0

                  }

                />

              </ProgressTrack>

              <TotalNumber>

                {String(images.length).padStart(

                  2,

                  "0"

                )}

              </TotalNumber>

            </ProgressContainer>

            {/* =================================================

                BOTTOM RIGHT VIEW BUTTON

            ================================================= */}

            <FullscreenButton

              type="button"

              onClick={openFullscreen}

              aria-label="View image fullscreen"

            >

              <FullscreenIcon />

            </FullscreenButton>

          </ProductImg>

        </Gallery>

      </Container>

      {/* =======================================================

          FULLSCREEN OVERLAY

      ======================================================= */}

      {isFullscreen &&

        typeof document !== "undefined" &&

        createPortal(

          <FullscreenOverlay

            initial={{

              opacity: 0,

            }}

            animate={{

              opacity: 1,

            }}

            exit={{

              opacity: 0,

            }}

            transition={{

              duration: 0.35,

            }}

          >

            {/* =================================================

                    FULLSCREEN TOP

                ================================================= */}

            <FullscreenTop>

              <FullscreenCollection>

                {t(

                  "footer.newsletter.eyebrow"

                )}

              </FullscreenCollection>

              <CloseButton

                type="button"

                onClick={() =>

                  setIsFullscreen(false)

                }

                aria-label="Close fullscreen gallery"

              >

                ×

              </CloseButton>

            </FullscreenTop>

            {/* =================================================

                    FULLSCREEN CONTENT

                ================================================= */}

            <FullscreenContent>

              <FullscreenImage
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchCancel}
              >

                <AnimatePresence initial={false} mode="sync" custom={visualDirection}>
                  {activeImage && (
                    <FullscreenSlide
                      key={activeImage}
                      custom={visualDirection}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={slideTransition}
                    >
                      <img src={activeImage} alt={productData?.name || "Product"} draggable={false} />
                    </FullscreenSlide>
                  )}
                </AnimatePresence>

              </FullscreenImage>

              {images.length > 1 &&

                !showSelectedSkuImage && (

                  <>

                    <FullscreenNavigation

                      $position="left"

                      type="button"

                      onClick={

                        handlePrevious

                      }

                      aria-label="Previous image"

                    >

                      ←

                    </FullscreenNavigation>

                    <FullscreenNavigation

                      $position="right"

                      type="button"

                      onClick={handleNext}

                      aria-label="Next image"

                    >

                      →

                    </FullscreenNavigation>

                  </>

                )}

            </FullscreenContent>

            {/* =================================================

                    FULLSCREEN BOTTOM

                ================================================= */}

            <FullscreenBottom>

              <FullscreenCounter>

                {String(

                  currentIndex + 1

                ).padStart(2, "0")}

                <span>/</span>

                {String(

                  Math.max(

                    images.length,

                    1

                  )

                ).padStart(2, "0")}

              </FullscreenCounter>

              <FullscreenHint>

                USE ← → TO NAVIGATE

              </FullscreenHint>

            </FullscreenBottom>

          </FullscreenOverlay>,

          document.body

        )}

    </>

  );

}

export default MainImages;

/* =========================================================
   CONTAINER
========================================================= */

const Container = styled.div`
  width: 100%;
`;

/* =========================================================
   GALLERY
========================================================= */

const Gallery = styled.div`
  width: 100%;

  display: grid;

  grid-template-columns: 62px minmax(0, 1fr);

  gap: 18px;

  align-items: stretch;

  @media (max-width: 768px) {
    display: flex;

    flex-direction: column;

    gap: 10px;
  }
`;

/* =========================================================
   THUMBNAILS
========================================================= */

const ImageDetailsContainer = styled.div`
  width: 62px;

  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 10px;

  max-height: 700px;

  overflow-y: auto;

  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: 768px) {
    order: 2;

    width: 100%;

    max-height: none;

    flex-direction: row;

    overflow-x: auto;

    overflow-y: hidden;

    gap: 8px;

    padding: 2px 0 5px;
  }
`;

/* =========================================================
   THUMBNAIL
========================================================= */

const Thumbnail = styled.button`
  flex: 0 0 auto;

  width: 58px;
  height: 58px;

  padding: 2px;

  border: 1px solid
    ${({ $active }) =>
    $active ? "#1A1917" : "#E5DED3"};

  background: #f7f5f0;

  overflow: hidden;

  cursor: pointer;

  transition:
    border-color 0.25s ease,
    transform 0.25s ease;

  &:hover {
    border-color: #1a1917;

    transform: translateY(-1px);
  }

  img {
    width: 100%;
    height: 100%;

    object-fit: cover;

    display: block;

    opacity: ${({ $active }) =>
    $active ? 1 : 0.65};

    transition: opacity 0.25s ease;
  }

  &:hover img {
    opacity: 1;
  }
`;
const SoldOutBadge = styled.span`
  position: absolute;
  top: 15px;
  right: 15px;
  z-index: 3;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 9px 16px;

  background: #1a1917;
  color: #ffffff;

  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  white-space: nowrap;
  pointer-events: none;
  user-select: none;

  @media (max-width: 768px) {
    top: 12px;
    right: 12px;
    padding: 7px 12px;
    font-size: 9px;
  }
`;
/* =========================================================
   MAIN IMAGE
========================================================= */

const ProductImg = styled.div`
  position: relative;

  width: 100%;

  min-height: 500px;

  background: #f7f5f0;

  overflow: hidden;

  display: flex;

  align-items: center;

  justify-content: center;

  @media (max-width: 1100px) {
    height: min(620px, 72vw);

    min-height: 450px;
  }

  @media (max-width: 768px) {
    order: 1;

    width: 100%;

    height: 495px;

    min-height: 0;
     width: calc(100% + 40px);
  margin-left: -20px;

  }
`;

/* =========================================================
   IMAGE VIEWPORT
========================================================= */

const ImageViewport = styled.div`
  width: 100%;

  height: 100%;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  @media (max-width: 768px) {
    touch-action: pan-y pinch-zoom;
  }
`;

/* =========================================================
   MAIN IMAGE
========================================================= */

// Keep slides in normal layout flow so desktop min-height still works.
const SlideTrack = styled.div`
  display: grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
`;

const SlideFrame = styled(motion.div)`
  grid-area: 1 / 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const MainImage = styled.img`
  display: block;

  width: 100%;

  height: 100%;

  max-width: 100%;

  max-height: 100%;

  object-fit: contain;

  object-position: center;

  user-select: none;

  -webkit-user-drag: none;

   @media (max-width: 450px) {
     object-fit: cover;

  }
`;

/* =========================================================
   TOP LEFT TEXT
   RTL SUPPORT ADDED HERE
========================================================= */

const ProgressContainer = styled.div`
display:none;
  position: absolute;
  top: 15px;

  left: 15px;

  z-index: 1;

  align-items: center;

  gap: 10px;
  width:80px;
  pointer-events: none;
  background: rgba(232, 241, 241, 0.13);

  padding:4px;

   @media (max-width: 500px) {
    display: flex;
  }

`;

/* =========================================================
   PROGRESS
========================================================= */

/* =========================================================
   PROGRESS NUMBERS
========================================================= */

const CurrentNumber = styled.span`
  color: #1a1917;

  font-size: 9px;

  font-weight: 600;

  letter-spacing: 0.14em;
`;

const TotalNumber = styled.span`
  color: #777168;

  font-size: 8px;

  letter-spacing: 0.12em;
`;

/* =========================================================
   PROGRESS TRACK
========================================================= */

const ProgressTrack = styled.span`
  position: relative;

  width: 55px;

  height: 1px;

  background: #ded4c4;

  overflow: hidden;

  @media (max-width: 768px) {
    width: 38px;
  }
`;

const ProgressBar = styled.span`
  position: absolute;

  left: 0;

  top: 0;

  height: 100%;

  width: ${({ $progress }) =>
    `${$progress}%`};

       background: rgb(134, 108, 50);

  transition: width 0.35s ease;
`;

/* =========================================================
   VIEW BUTTON
========================================================= */

const FullscreenButton = styled.button`
  position: absolute;

  left: 15px;

  bottom: 15px;

  z-index: 1;

  display: flex;

  align-items: center;

  gap: 8px;

  height: 34px;

  padding: 0 11px;

  border: 1px solid rgba(26, 25, 23, 0.12);

    background: rgb(255, 255, 255);

  backdrop-filter: blur(10px);

  color: #1a1917;

  cursor: pointer;

  transition:
    background 0.25s ease,
    color 0.25s ease,
    transform 0.25s ease;

  svg {
    font-size: 17px;
  }

  @media (max-width: 768px) {

    height: 20px;

    padding: 0 4px;

    gap: 6px;

  }
`;

/* =========================================================
   NAVIGATION
========================================================= */

const NavigationButton = styled.button`
  position: absolute;

  ${({ $left }) =>
    $left
      ? "left: 18px;"
      : "right: 18px;"}

  top: 50%;

  transform: translateY(-50%);

  z-index: 1;

  width: 42px;

  height: 42px;

  display: flex;

  align-items: center;

  justify-content: center;

  border: 1px solid rgba(26, 25, 23, 0.1);

  background: rgb(255, 255, 255);

  backdrop-filter: blur(10px);

  -webkit-backdrop-filter: blur(10px);

  color: #1a1917;

  cursor: pointer;

  opacity: 0;

  transition:
    opacity 0.25s ease,
    background 0.25s ease,
    color 0.25s ease;

  ${ProductImg}:hover & {
    opacity: 1;
  }

  @media (hover: hover) and (pointer: fine) {
  &:hover {
    background: #aa8f5a;
    color: #ffffff;
  }
}

  svg {
    font-size: 21px;
  }

  @media (max-width: 768px) {
    display: none;
  }
`;

/* =========================================================
   LUXURY FULLSCREEN
*/

const FullscreenOverlay = styled(motion.div)`
  position: fixed;

  inset: 0;

  z-index: 999;

  width: 100%;
  height: 100%;

  display: flex;
  flex-direction: column;
  align-items:center;
  justify-content:center;

  background: #171614;

  color: #f4f0e9;

  overscroll-behavior: contain;

`;

/* =========================================================
   FULLSCREEN TOP
========================================================= */

const FullscreenTop = styled.div`
  position: absolute;

  top: 0;
  left: 0;
  right: 0;

  z-index: 999;

  height: 78px;

  display: flex;

  align-items: center;

  justify-content: space-between;

  padding: 0 34px;

  box-sizing: border-box;

  @media (max-width: 700px) {
    height: 70px;
    padding: 0 22px;
  }

  @media (max-width: 480px) {
    height: 64px;
    padding: 0 18px;
  }
`;

/* =========================================================
   FULLSCREEN COLLECTION
========================================================= */

const FullscreenCollection = styled.span`
  font-size: 9px;

  letter-spacing: 0.3em;

  color: #b9aa9a;
  direction:rtl;
  @media (max-width: 480px) {
    font-size: 7px;
    letter-spacing: 0.22em;
  }
`;

/* =========================================================
   CLOSE
========================================================= */

const CloseButton = styled.button`
  width: 38px;
  height: 38px;

  display: flex;

  align-items: center;
  justify-content: center;

  border: 1px solid
    rgba(255, 255, 255, 0.16);

  background: transparent;

  color: #f4f0e9;

  font-size: 24px;
  font-weight: 200;

  cursor: pointer;

  transition:
    background 200ms ease,
    border-color 200ms ease;

  &:hover {
    background:
      rgba(255, 255, 255, 0.08);

    border-color:
      rgba(255, 255, 255, 0.3);
  }

  @media (max-width: 480px) {
    width: 36px;
    height: 36px;
    font-size: 22px;
  }
`;

/* =========================================================
   FULLSCREEN CONTENT
========================================================= */

const FullscreenContent = styled.div`

  @media (max-width: 700px) {

  }

  @media (max-width: 480px) {
  }

`;

/* =========================================================
   FULLSCREEN IMAGE
========================================================= */

const FullscreenSlide = styled(motion.div)`
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
`;

const FullscreenImage = styled.div`

  display:grid;
  overflow: hidden;
  max-width: 100vw;
  justify-content:center;
  align-items:center;

  user-select: none;

  -webkit-user-drag: none;

  @media (max-width: 768px) {
    touch-action: pan-y pinch-zoom;
  }
   img{
    object-fit: contain;
      height: 100vh;

   }
    @media (max-width: 700px) {
      img{
      width: 100%;
      height: 100%;
}
  }

`;

/* =========================================================
   FULLSCREEN NAVIGATION
========================================================= */

const FullscreenNavigation = styled.button`
  position: absolute;

  top: 50%;

  ${({ $position }) =>
    $position === "left"
      ? "left: 28px;"
      : "right: 28px;"}

  transform: translateY(-50%);

  width: 50px;
  height: 50px;

  border: 1px solid
    rgba(255, 255, 255, 0.15);

  background:
    rgba(255, 255, 255, 0.04);

  color: #f4f0e9;

  font-size: 18px;

  cursor: pointer;

  transition:
    background 200ms ease,
    border-color 200ms ease;

  &:hover {
    background:
      rgba(255, 255, 255, 0.1);

    border-color:
      rgba(255, 255, 255, 0.3);
  }

  @media (max-width: 768px) {
    display: none;
  }
`;

/* =========================================================
   FULLSCREEN BOTTOM
========================================================= */

const FullscreenBottom = styled.div`
  position: absolute;

  left: 0;
  right: 0;
  bottom: 0;

  z-index: 1;

  height: 74px;

  display: flex;

  align-items: center;

  justify-content: space-between;

  padding: 0 34px;

  box-sizing: border-box;

  @media (max-width: 700px) {
    height: 64px;
    padding: 0 22px;
  }

  @media (max-width: 480px) {
    height: 56px;
    padding: 0 18px;
  }
`;

/* =========================================================
   FULLSCREEN COUNTER
========================================================= */

const FullscreenCounter = styled.span`
  display: flex;

  align-items: center;

  gap: 8px;

  font-size: 10px;

  letter-spacing: 0.16em;

  color: #ddd6cc;

  span {
    color: #746b61;
  }

  @media (max-width: 480px) {
    font-size: 8px;
    gap: 6px;
  }
`;

/* =========================================================
   FULLSCREEN HINT
========================================================= */

const FullscreenHint = styled.span`
  font-size: 7px;

  letter-spacing: 0.2em;

  color: #746b61;

  @media (max-width: 600px) {
    display: none;
  }
`;
