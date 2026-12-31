
import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import Description from "./Description";
import ReviewsLayout from "./reviews/ReviewsLayout";
import { useTranslation } from "react-i18next";

function AboutProductLayout({ isActive, setIsActive }) {
  const { t, i18n } = useTranslation();

  const descriptionRef = useRef(null);
  const reviewsRef = useRef(null);
  const tabsWrapperRef = useRef(null);

  // Remembers the section selected by clicking.
  const clickedSection = useRef(null);

  useEffect(() => {
    let scrollTimer;

    const handleScroll = () => {
      // If navigation was clicked, preserve its active state.
      if (clickedSection.current !== null) {
        clearTimeout(scrollTimer);

        // Release the selection after smooth scrolling finishes.
        scrollTimer = setTimeout(() => {
          clickedSection.current = null;
        }, 200);

        return;
      }

      const reviews = reviewsRef.current;
      const tabs = tabsWrapperRef.current;

      if (!reviews || !tabs) return;

      const activationPoint =
        tabs.getBoundingClientRect().bottom;

      const reviewsTop =
        reviews.getBoundingClientRect().top;

      setIsActive(reviewsTop <= activationPoint ? 3 : 1);
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(scrollTimer);
    };
  }, [setIsActive]);

  const scrollToSection = (ref, id) => {
    if (!ref.current) return;

    clickedSection.current = id;
    setIsActive(id);

    ref.current.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <Container id="reviews">
      <TabsWrapper ref={tabsWrapperRef}>
        <Tabs dir={i18n.dir() === "rtl" ? "rtl" : "ltr"}>
          <Tab
            type="button"
            $active={isActive === 1}
            onClick={() => scrollToSection(descriptionRef, 1)}
          >
            {t("productInfo.description")}
          </Tab>

          <Tab
            type="button"
            $active={isActive === 3}
            onClick={() => scrollToSection(reviewsRef, 3)}
          >
            {t("productInfo.CostumerReviews")}
          </Tab>
        </Tabs>
      </TabsWrapper>

      <Content>
        <div ref={descriptionRef} id="product-description">
          <Description />
        </div>

        <div ref={reviewsRef} id="product-reviews">
          <ReviewsLayout />
        </div>
      </Content>
    </Container>
  );
}

export default AboutProductLayout;


const Container = styled.section`
  width: 100%;
`;

const TabsWrapper = styled.div`
  position: sticky;
  top: 94px;
  z-index: 1;
  display: flex;
  justify-content: center;
  width: 100%;
  background: #F6F3ED;

  @media (max-width: 700px) {
    top: 70px;
    padding: 16px 0;
  }
`;

const Tabs = styled.nav`
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1.5px solid #eee9e2;
  width: 100%;
`;

const Tab = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 15px 0;
  border: none;
  background: transparent;
  flex: 1;

  color: ${({ $active }) =>
    $active ? "#211e1a" : "#8b8278"};

  font-family: Georgia, serif;
  font-size: clamp(18px, 1vw, 23px);
  font-weight: ${({ $active }) => ($active ? 500 : 400)};
  line-height: 1.2;
  letter-spacing: 0.015em;
  white-space: nowrap;
  cursor: pointer;

  transition:
    color 220ms ease,
    opacity 220ms ease;

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 1.5px;
    background: #000000;

    transform: scaleX(${({ $active }) => ($active ? 1 : 0)});
    transform-origin: center;

    transition: transform 280ms
      cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover {
    color: #211e1a;
  }

  &:focus-visible {
    outline: 1px solid #a88a62;
    outline-offset: 6px;
  }

  @media (max-width: 550px) {
    font-size: 17px;
  }

  @media (max-width: 400px) {
    font-size: 15px;
  }
`;

const Content = styled.div`
  width: 100%;
  padding-top: 10px;

  #product-description,
  #product-reviews {
    scroll-margin-top: 150px;
  }
`;
