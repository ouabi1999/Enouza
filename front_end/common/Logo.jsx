import React from 'react'
import { Link } from 'react-router-dom';
import styled from 'styled-components'
function Logo() {
  return (
      <LogoLink to="/">

            <BrandLogo>

              <img
                src="https://res.cloudinary.com/dzpzy1o1y/image/upload/f_auto,q_auto,w_100/v1791076399/enouza_logo_black_vpsxgw.png"

                alt="ENOUZA"
              />

              <span>NOUZA</span>

            </BrandLogo>

          </LogoLink>
  )
}

export default Logo


const LogoLink = styled(Link)`
  display: inline-flex;
  flex-shrink: 0;

  @media (max-width: 860px) {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
`;

const BrandLogo = styled.div`
  display: flex;
  align-items: center;
  color: #20201d;
  font: 26px / 1 Georgia, serif;
  letter-spacing: 0.15em;

  img {
    display: block;
    width: 26px;
  }

  @media (max-width: 420px) {
    font-size: 22px;

    img {
      width: 22px;
    }
  }
`;