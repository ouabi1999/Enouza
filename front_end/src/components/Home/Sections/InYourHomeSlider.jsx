
import React, { useRef } from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { optimizeCloudinaryImage } from "../../../utilis/cloudinary";
import { Swiper, SwiperSlide } from "swiper/react";

import "swiper/css";

function InYourHomeSlider() {
  const { t } = useTranslation();
  const swiperRef = useRef(null);

  const images = [
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1798211799/image00001_gmtxao.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1797801015/imgi_54_958232319_17965358952255903_8450517086140104141_n_jw4auf.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1797800212/imgi_27_958294686_1198956912653637_8912994129783022291_n_is1zvz.png",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651539/enouza/products/imgi_509_VIOLA_MARBLE_PRODUCT_PAGE_4_d3b71aa0-0cc4-4fd0-afda-7c2ebc5fc876_z9ittr.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1797798995/IMG_4892_s4qu3g.heic",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651538/enouza/products/imgi_477_VIOLA_MARBLE_PRODUCT_PAGE_4_ryz7o8.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651536/enouza/products/imgi_394_PORTABLE_LAMP_AURIE_BLOSSHOLM_34_11_nnuk88.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651534/enouza/products/imgi_66_789347683_18128114612504741_5460984068981384882_n_jwsfq6.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651532/enouza/products/imgi_543_VIOLA_MARBLE_PRODUCT_PAGE_1_f3b00d2e-295e-4c78-aa94-b6b977a3974f_egvsqc.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651531/enouza/products/imgi_505_VIOLA_MARBLE_PRODUCT_PAGE_4_d3b71aa0-0cc4-4fd0-afda-7c2ebc5fc876_x1c5jp.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651530/enouza/products/imgi_68_783753534_18127103324504741_1561167418310626593_n_zm8cas.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651523/enouza/products/imgi_758_SnapInsta.to_560998532_18539425210021416_1675032473802283587_n_mwaqu4.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651524/enouza/products/imgi_762_ugc_section_new_content_5_nc0v9w.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651410/enouza/products/imgi_31_32cd18dfefbb4435967166bb971aff4a.thumbnail.0000000000_rtyliu.jpg",
    "https://res.cloudinary.com/dzpzy1o1y/image/upload/v1791651409/enouza/products/imgi_15_Aurie_PDP_Sep_2_b1niom.jpg",
  ];

  const goToPrevious = () => {
    swiperRef.current?.slidePrev();
  };

  const goToNext = () => {
    swiperRef.current?.slideNext();
  };

  return (
    <Section dir="ltr">
      <Container>
        <SectionHeaderRow>
          <Header>
            <Title>{t("homePage.homeInsperation")}</Title>

            <Subtitle>
              {t("homePage.homeInspirationDescription")}
            </Subtitle>
          </Header>

          <NavigationArea>
            <NavigationButton
              type="button"
              aria-label="Previous images"
              onClick={goToPrevious}
            >
              <Arrow $direction="prev" />
            </NavigationButton>

            <NavigationButton
              type="button"
              aria-label="Next images"
              onClick={goToNext}
            >
              <Arrow $direction="next" />
            </NavigationButton>
          </NavigationArea>
        </SectionHeaderRow>

        <SwiperWrapper>
          <Swiper
            className="home-inspiration-swiper"
            loop={images.length > 4}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            slidesPerView={1.25}
            spaceBetween={16}
            speed={650}
            watchOverflow
            breakpoints={{
              480: {
                slidesPerView: 1.6,
                spaceBetween: 18,
              },
              600: {
                slidesPerView: 2,
                spaceBetween: 20,
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 22,
              },
              1024: {
                slidesPerView: 4,
                spaceBetween: 24,
              },
              1440: {
                slidesPerView: 4,
                spaceBetween: 28,
              },
            }}
          >
            {images.map((img, index) => (
              <SwiperSlide key={img}>
                <ProductCard>
                  <ImageWrapper>
                    <ProductImage
                      src={optimizeCloudinaryImage(img, {
                        width: 600,
                        height: 923,
                        quality: "auto:good",
                      })}
                      alt={`Enouza lighting inspiration ${index + 1}`}
                      loading={index < 2 ? "eager" : "lazy"}
                      fetchPriority={
                        index === 0 ? "high" : "auto"
                      }
                      decoding="async"
                    />
                  </ImageWrapper>
                </ProductCard>
              </SwiperSlide>
            ))}
          </Swiper>
        </SwiperWrapper>
      </Container>
    </Section>
  );
}

export default InYourHomeSlider;

/* SECTION */

const Section = styled.section`
  width: 100%;
  background: #f7f5f0;
  padding: 38px 0;
  overflow: hidden;

  @media (max-width: 600px) {
    padding: 28px 0;
  }
`;

/* CONTAINER */

const Container = styled.div`
  width: min(1440px, calc(100% - 64px));
  margin: 0 auto;

  @media (max-width: 600px) {
    width: calc(100% - 32px);
  }
`;

/* HEADER */

const SectionHeaderRow = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 60px;
  margin-bottom: 30px;

  @media (max-width: 600px) {
    margin-bottom: 22px;
    min-height: 50px;
  }
`;

const Header = styled.div`
  width: min(700px, 100%);
  margin: 0 auto;
  text-align: center;
  padding: 0 90px;

  @media (max-width: 900px) {
    padding: 0;
  }
`;

const Title = styled.h2`
  margin: 0;
  width: 100%;
  color: #9b815f;
  font-size: clamp(30px, 2.5vw, 46px);
  font-family: "DM Sans", sans-serif;
  font-weight: 400;
  letter-spacing: 2px;
  line-height: 1.2;
  text-align: center;
  overflow-wrap: anywhere;

  @media (max-width: 600px) {
    font-size: clamp(25px, 6vw, 34px);
    letter-spacing: 1.2px;
  }
`;

const Subtitle = styled.p`
  margin: 10px 0 0;
  color: #77716a;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.7;
  letter-spacing: 0.2px;

  @media (max-width: 600px) {
    font-size: 12px;
    max-width: 300px;
    margin: 8px auto 0;
  }
`;

/* NAVIGATION */

const NavigationArea = styled.div`
  position: absolute;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 9px;
  direction: ltr;

  @media (max-width: 900px) {
    display: none;
  }
`;

const NavigationButton = styled.button`
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid #d4cec5;
  border-radius: 50%;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #25221f;
  transition: background 0.3s ease, border-color 0.3s ease,
    color 0.3s ease, transform 0.3s ease;

  &:hover {
    background: #25221f;
    border-color: #25221f;
    color: #fff;
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid #9b815f;
    outline-offset: 4px;
  }
`;

const Arrow = styled.span`
  width: 8px;
  height: 8px;
  border-top: 1px solid currentColor;
  border-right: 1px solid currentColor;

  transform: ${({ $direction }) =>
    $direction === "prev" ? "rotate(-135deg)" : "rotate(45deg)"};

  ${({ $direction }) =>
    $direction === "prev"
      ? "margin-left: 3px;"
      : "margin-right: 3px;"}
`;

/* SWIPER */

const SwiperWrapper = styled.div`
  width: 100%;

  .swiper {
    width: 100%;
    overflow: visible;
  }

  .swiper-wrapper {
    display: flex;
  }

  .swiper-slide {
    height: auto;
    flex-shrink: 0;
  }
`;

/* PRODUCT CARD */

const ProductCard = styled.article`
  width: 100%;
  position: relative;
`;

/* IMAGE */

const ImageWrapper = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 0.65;
  overflow: hidden;
  background: #ebe7df;
  isolation: isolate;
`;

const ProductImage = styled.img`
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1);
  transition: transform 1s cubic-bezier(0.16, 1, 0.3, 1);

  ${ImageWrapper}:hover & {
    transform: scale(1.035);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
