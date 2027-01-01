
import React from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";

import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";

const ProductCommitments = () => {
  const { t } = useTranslation();

  const commitments = [
    {
      id: "returns",
      icon: RefreshOutlinedIcon,
    },
    {
      id: "delivery",
      icon: LocalShippingOutlinedIcon,
    },
    {
      id: "warranty",
      icon: WorkspacePremiumOutlinedIcon,
    },
  ];

  return (
    <Section>
      {commitments.map(({ id, icon: Icon }) => (
        <Commitment key={id}>
          <IconWrapper>
            <Icon aria-hidden="true" />
          </IconWrapper>

          <Content>
            <Title>{t(`commitments.${id}.shortTitle`)}</Title>
            <Description>
              {t(`commitments.${id}.shortDescription`)}
            </Description>
          </Content>
        </Commitment>
      ))}
    </Section>
  );
};

export default ProductCommitments;

const Section = styled.section`
  width: 100%;
  box-sizing: border-box;
  padding: 2px 0;
  color: #292622;
  background: transparent;
`;

const Commitment = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 0;

  & + & {
    border-top: 1px solid #eeeae3;
  }
`;

const IconWrapper = styled.div`
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 6px;
  background: #f4f0e9;

  svg {
    font-size: 21px;
    color: #9a8060;
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #292622;
  line-height: 1.4;
  letter-spacing: 0.1px;
`;

const Description = styled.div`
  margin-top: 3px;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  color: #817b72;
`;
