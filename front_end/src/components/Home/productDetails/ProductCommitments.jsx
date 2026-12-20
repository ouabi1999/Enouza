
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
  padding: 0 16px;
  color: #3d3a36;
  background: #faf9f6;
  border: 1px solid #e4ded4;
  border-radius: 4px;
`;

const Commitment = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 0;

  & + & {
    border-top: 1px solid #e4ded4;
  }
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  svg {
    font-size: 22px;
    color: #9a8d78;
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #292622;
  line-height: 1.4;
`;

const Description = styled.div`
  margin-top: 3px;
  font-size: 11px;
  line-height: 1.5;
  color: #817b72;
`;
