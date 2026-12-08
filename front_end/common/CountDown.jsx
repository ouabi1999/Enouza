
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";

// =========================================================
// OFFER CONFIGURATION
// =========================================================

const OFFER_DEADLINE_ISO = "2026-12-15T23:59:59+01:00";
const OFFER_DEADLINE = new Date(OFFER_DEADLINE_ISO).getTime();

const pad = (value) => String(value).padStart(2, "0");

// ISO 8601 duration format
const isoDuration = (value, key) => {
  if (key === "days") return `P${value}D`;

  const designator = {
    hours: "H",
    minutes: "M",
    seconds: "S",
  }[key];

  return `PT${value}${designator}`;
};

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

  const deadlineLabel = new Intl.DateTimeFormat(i18n.language, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(OFFER_DEADLINE));

  const units = [
    { value: timeLeft?.days ?? 0, key: "days" },
    { value: timeLeft?.hours ?? 0, key: "hours" },
    { value: timeLeft?.minutes ?? 0, key: "minutes" },
    { value: timeLeft?.seconds ?? 0, key: "seconds" },
  ];

  // =========================================================
  // EXPIRED STATE
  // =========================================================

  if (expired) {
    return (
      <Wrapper role="status" aria-live="polite">
        <TopRow>
          <Caption>
            <AccentDot />
            {t("countdownSection.offerExpired", {
              defaultValue: "Offer has ended",
            })}
          </Caption>

          <DateLabel>{deadlineLabel}</DateLabel>
        </TopRow>
      </Wrapper>
    );
  }

  if (!timeLeft) return null;

  // =========================================================
  // ACCESSIBILITY
  // =========================================================

  const ariaLabel = t("countdownSection.ariaLabel", {
    defaultValue:
      "Offer ends {{date}}. Time remaining: {{days}} days, {{hours}} hours, {{minutes}} minutes.",
    date: deadlineLabel,
    ...timeLeft,
  });

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <Wrapper
      role="timer"
      aria-label={ariaLabel}
      aria-live="off"
    >
      <TopRow>
        <Caption>
          <AccentDot />
          {t("countdownSection.offerEndsIn", {
            defaultValue: "BLACK FRIDAY OFFER",
          })}
        </Caption>

        <DateLabel>{deadlineLabel}</DateLabel>
      </TopRow>

      <CountdownRow aria-hidden="true">
        {units.map((unit) => (
          <Cell key={unit.key}>
            <Digits dateTime={isoDuration(unit.value, unit.key)}>
              {pad(unit.value)}
            </Digits>

            <Label>
              {t(`countdownSection.${unit.key}`, {
                defaultValue: unit.key,
              })}
            </Label>
          </Cell>
        ))}
      </CountdownRow>
    </Wrapper>
  );
};

export default Countdown;

// =========================================================
// STYLING — ENOUZA CREAM & TERRACOTTA
// =========================================================

const Wrapper = styled.section`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;

  margin: 12px 0;
  padding: 11px 13px;

  background: #F5EDE4;
  border: 1px solid #E5D8CC;

  color: #49372D;
  font-family: inherit;

  @media (max-width: 600px) {
    margin: 10px 0;
    padding: 10px 11px;
  }

  @media (max-width: 360px) {
    padding: 9px;
  }
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  margin-bottom: 10px;
`;

const Caption = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;

  color: #49372D;
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  line-height: 1.4;

  min-width: 0;

  @media (max-width: 360px) {
    font-size: 8px;
    letter-spacing: 0.07em;
  }
`;

const AccentDot = styled.span`
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: #B4775D;
`;

const DateLabel = styled.span`
  color: #987D6D;
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.01em;
  white-space: nowrap;
  line-height: 1.4;

  @media (max-width: 360px) {
    font-size: 9px;
  }
`;

const CountdownRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  direction: ltr;
  min-width: 0;

  border-top: 1px solid #E5D8CC;
  padding-top: 9px;
`;

const Cell = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 5px;

  min-width: 0;
  text-align: center;
  position: relative;

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    right: 0;
    top: 10%;
    height: 80%;
    width: 1px;
    background: #E5D8CC;
  }

  @media (max-width: 360px) {
    gap: 3px;
  }
`;

const Digits = styled.time`
  color: #49372D;
  font-size: 22px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
  letter-spacing: -0.045em;
  line-height: 1;

  @media (max-width: 600px) {
    font-size: 20px;
  }

  @media (max-width: 380px) {
    font-size: 17px;
  }
`;

const Label = styled.span`
  color: #987D6D;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 0.075em;
  text-transform: uppercase;
  line-height: 1;

  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  @media (max-width: 380px) {
    font-size: 7px;
    letter-spacing: 0.025em;
  }
`;
