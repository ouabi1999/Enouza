import React, { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { useTranslation } from "react-i18next";

// =========================================================
// OFFER CONFIGURATION
// =========================================================

const OFFER_DEADLINE = new Date("2026-12-15T23:59:59+01:00").getTime();

const pad = (value) => String(value).padStart(2, "0");

const Countdown = () => {
  const { t, i18n } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const tick = () => {
      const diff = OFFER_DEADLINE - Date.now();

      if (diff <= 0) {
        setTimeLeft(null);
        setExpired(true);
        return;
      }

      setExpired(false);

      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // Localized deadline label — informational, not promotional
  const deadlineLabel = new Intl.DateTimeFormat(i18n.language, {
    month: "short",
    day: "numeric",
  }).format(new Date(OFFER_DEADLINE));

  const units = [
    { value: timeLeft?.days ?? 0, key: "days" },
    { value: timeLeft?.hours ?? 0, key: "hours" },
    { value: timeLeft?.minutes ?? 0, key: "minutes" },
    { value: timeLeft?.seconds ?? 0, key: "seconds" },
  ];

  if (expired) {
    return (
      <Wrapper>
        <OfferDivider>
          <DividerLine />
          <OfferLabel>
            {t("countdownSection.limitedTimeOffer")}
          </OfferLabel>
          <DividerLine />
        </OfferDivider>

        <ExpiredMessage>
          {t("countdownSection.offerEnded", {
            defaultValue: "Offer ended {{date}}",
            date: deadlineLabel,
          })}
        </ExpiredMessage>
      </Wrapper>
    );
  }

  if (!timeLeft) return null;

  // Full spoken sentence for screen readers — actual values, not a generic phrase
  const ariaLabel = t("countdownSection.ariaLabel", {
    defaultValue:
      "Offer ends {{date}}. Time remaining: {{days}} days, {{hours}} hours, {{minutes}} minutes.",
    date: deadlineLabel,
    ...timeLeft,
  });

  return (
    <Wrapper role="timer" aria-label={ariaLabel} aria-live="off">
      <OfferDivider>
        <DividerLine />

        <OfferLabel>
          <AccentDot />
          {t("countdownSection.limitedTimeOffer")}
        </OfferLabel>

        <DividerLine />
      </OfferDivider>

      {/* Visual timer hidden from AT — aria-label on Wrapper carries the sentence */}
      <Timer aria-hidden="true">
        {units.map((unit, index) => (
          <React.Fragment key={unit.key}>
            <Cell>
              <Digits dateTime={`P${unit.value}${unit.key[0].toUpperCase()}`}>
                {pad(unit.value)}
              </Digits>

              <Label>{t(`countdownSection.${unit.key}`)}</Label>
            </Cell>

            {index < units.length - 1 && (
              <Separator aria-hidden="true">:</Separator>
            )}
          </React.Fragment>
        ))}
      </Timer>
    </Wrapper>
  );
};

export default Countdown;

// =========================================================
// ANIMATIONS
// =========================================================

const softPulse = keyframes`
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.4; }
`;

// =========================================================
// MAIN WRAPPER
// =========================================================

const Wrapper = styled.section`
  width: 100%;
  max-width: 650px;
  min-width: 0;
  margin: 12px auto;
  padding: 13px 15px;
  box-sizing: border-box;

  border-top: 1px solid #E6DCC8;
  border-radius: 8px;

  color: #1D1C1A;
  font-family: inherit;

  @media (max-width: 600px) {
    padding: 11px 13px;
    margin: 10px auto;
  }

  @media (max-width: 360px) {
    padding: 9px 11px;
    margin: 8px auto;
  }
`;

// =========================================================
// OFFER DIVIDER
// =========================================================

const OfferDivider = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 0;
  margin-bottom: 12px;

  @media (max-width: 480px) {
    gap: 7px;
    margin-bottom: 10px;
  }
`;

const DividerLine = styled.span`
  flex: 1;
  min-width: 12px;
  height: 1px;
  background: #B39A76;
  opacity: 0.8;
`;

const OfferLabel = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 0;

  color: #806947;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.4px;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;

  @media (max-width: 480px) {
    gap: 5px;
    font-size: 8px;
    letter-spacing: 0.8px;
  }

  @media (max-width: 360px) {
    font-size: 7px;
    letter-spacing: 0.5px;
  }
`;

const AccentDot = styled.span`
  width: 5px;
  height: 5px;
  flex: 0 0 5px;
  border-radius: 50%;
  background: #B39A76;

  animation: ${softPulse} 2s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// =========================================================
// TIMER
// =========================================================

const Timer = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 13px;
  min-width: 0;
  direction: ltr;

  @media (max-width: 480px) {
    gap: 9px;
  }

  @media (max-width: 360px) {
    gap: 6px;
  }
`;

const Cell = styled.div`
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 5px;
  min-width: 0;

  @media (max-width: 480px) {
    gap: 3px;
  }

  @media (max-width: 360px) {
    gap: 2px;
  }
`;

const Digits = styled.time`
  color: #1D1C1A;
  font-size: 25px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  letter-spacing: -0.8px;
  line-height: 1;
  white-space: nowrap;

  @media (max-width: 600px) {
    font-size: 22px;
  }

  @media (max-width: 380px) {
    font-size: 18px;
  }
`;

const Label = styled.span`
  color: #967D5B;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.5px;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;

  @media (max-width: 480px) {
    font-size: 7px;
    letter-spacing: 0.2px;
  }

  @media (max-width: 360px) {
    font-size: 6px;
  }
`;

const Separator = styled.span`
  color: #B39A76;
  font-size: 19px;
  font-weight: 400;
  line-height: 1;
  transform: translateY(-2px);

  @media (max-width: 380px) {
    font-size: 15px;
  }
`;

// =========================================================
// EXPIRED
// =========================================================

const ExpiredMessage = styled.p`
  margin: 0;
  padding: 5px 0;

  color: #806947;
  font-size: 11px;
  font-weight: 600;
  text-align: center;
`;