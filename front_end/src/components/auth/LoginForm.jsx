
import React, { useState, useLayoutEffect } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import styled from "styled-components";
import {
  TextField,
  Button,
  IconButton,
  InputAdornment,
  CircularProgress,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useFormik } from "formik";
import * as Yup from "yup";

import ApiInstance from "../../../common/baseUrl";
import { setLogin } from "../../features/authSlice";
import { useLocation, useNavigate } from "react-router-dom";
function LoginForm({ show, t, i18n }) {
  const dispatch = useDispatch();
  const isAuth = window.localStorage.getItem("access_token");
  const isRTL = i18n.dir() === "rtl";
  const navigate = useNavigate();
 const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const getReturnTo = () => {
    const from = location.state?.from;

    if (
      typeof from === "string" &&
      from.startsWith("/") &&
      !from.startsWith("//") &&
      !from.startsWith("/login") &&
      !from.startsWith("/register") &&
      !from.startsWith("/signup")
    ) {
      return from;
    }

    return "/";
  };

  const returnTo = getReturnTo();
  useLayoutEffect(() => {
    if (isAuth !== null) {
      window.location.href = "/";
    }
  }, [isAuth]);

  const editSchema = Yup.object({
    email: Yup.string()
      .email(t("errors.error_invalid_email"))
      .required(t("common.please_enter_your_email")),

    password: Yup.string()
      .required(t("common.please_enter_your_password")),
  });


  const sign_in = async (values) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await ApiInstance.post("login/", values);

      dispatch(setLogin(response.data));

      navigate(returnTo, { replace: true });

    } catch (err) {
      const status = err.response?.status;

      if (status === 400) {
        setError(t("errors.error_invalid_credentials"));
      } else if (status === 401) {
        setError(t("errors.error_user_not_found"));
      } else {
        setError(t("errors.error_something_went_wrong"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: editSchema,
    onSubmit: sign_in,
  });

  if (isAuth !== null) return null;

  return (
    <Form onSubmit={formik.handleSubmit} dir={isRTL ? "rtl" : "ltr"}>

      <BrandHeader>
        <BrandName src="https://res.cloudinary.com/dzpzy1o1y/image/upload/v1798158809/ENOUZA_Ornate_Serif_Wordmark_ekvu9m.png" alt="enouza"/>
        <BrandLine />
        <Eyebrow>{t("common.login")}</Eyebrow>
      </BrandHeader>

    

      <Fields>

        <FieldGroup>
          <FieldLabel>
            {t("common.email")}
          </FieldLabel>

          <StyledTextField
            fullWidth
            name="email"
            type="email"
            placeholder="example@email.com"
            value={formik.values.email}
            onChange={(e) => {
              setError(null);
              formik.handleChange(e);
            }}
            onBlur={formik.handleBlur}
            error={formik.touched.email && Boolean(formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
            autoComplete="email"
            variant="outlined"
            size="medium"
          />
        </FieldGroup>

        <FieldGroup>
          <FieldLabel>
            {t("common.password")}
          </FieldLabel>

          <StyledTextField
            fullWidth
            name="password"
            placeholder="••••••••"
            type={showPassword ? "text" : "password"}
            value={formik.values.password}
            onChange={(e) => {
              setError(null);
              formik.handleChange(e);
            }}
            onBlur={formik.handleBlur}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={formik.touched.password && formik.errors.password}
            autoComplete="current-password"
            variant="outlined"
            size="medium"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </FieldGroup>

      </Fields>

      {error && (
        <ErrorMessage role="alert">
          {error}
        </ErrorMessage>
      )}

      <ForgotWrapper>
        <StyledLink
          to="#"
          onClick={(e) => {
            e.preventDefault();
            show("reset");
          }}
        >
          {t("common.forgot_password")}
        </StyledLink>
      </ForgotWrapper>

      <SubmitButton
        type="submit"
        variant="contained"
        fullWidth
        disabled={isLoading}
      >
        {isLoading ? (
          <CircularProgress size={21} color="inherit" />
        ) : (
          t("common.login")
        )}
      </SubmitButton>

      <RegisterText>
        New to Enouza? {" "}
        <StyledLink
          to="#"
          onClick={(e) => {
            e.preventDefault();
            show("sign-up");
          }}
        >
          {t("common.create_an_account")}
        </StyledLink>
      </RegisterText>

    

    </Form>
  );
}

export default LoginForm;


// --------------------------------------------------
// STYLES
// --------------------------------------------------

const Form = styled.form`
  width: 100%;
  max-width: 440px;
  min-height: 0;
  margin: 45px auto;
  padding: 38px 42px 28px;

  display: flex;
  flex-direction: column;

  background: #fff;
  border: 1px solid #eae5dd;
  border-radius: 2px;

  @media (max-width: 490px) {
    width: calc(100% - 32px);
    margin: 24px auto;
    padding: 30px 22px 24px;
  }
`;

const BrandHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32px;
`;

const BrandName = styled.img`
  width: clamp(100px, 12vw, 150px);
`;

const BrandLine = styled.div`
  width: 32px;
  height: 1px;
  background: #b39a76;
  margin: 13px 0;
`;

const Eyebrow = styled.span`
  color: #9a8b79;
  font-size: 10px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
`;

const Heading = styled.h2`
  margin: 0;
  text-align: center;
  color: #211e1a;
  font-family: Georgia, serif;
  font-weight: 400;
  font-size: 29px;
`;

const SubHeading = styled.p`
  margin: 12px 0 32px;
  text-align: center;
  color: #8b8278;
  font-size: 13px;
  line-height: 1.7;
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 23px;
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
`;

const FieldLabel = styled.label`
  color: #39342e;
  font-size: 13px;
  font-weight: 500;
`;

const StyledTextField = styled(TextField)`
  & .MuiOutlinedInput-root {
    border-radius: 2px;
    background: #fff;
    font-size: 14px;

    & fieldset {
      border-color: #e5dfd6;
      transition: border-color 180ms ease;
    }

    &:hover fieldset {
      border-color: #b39a76;
    }

    &.Mui-focused fieldset {
      border-color: #9b8060;
      border-width: 1px;
    }
  }

  & .MuiOutlinedInput-input {
    padding: 14px 15px;
    font-size: 16px;
  }

  & .MuiFormHelperText-root {
    margin-left: 0;
    margin-right: 0;
    font-size: 11px;
  }
`;

const ForgotWrapper = styled.div`
  display: flex;
  justify-content: flex-end;
  margin: 17px 0 23px;
`;

const StyledLink = styled(Link)`
  color: #8b7355;
  text-decoration: none;
  font-size: 12px;
  font-weight: 500;
  transition: color 180ms ease;

  &:hover {
    color: #211e1a;
    text-decoration: underline;
  }
`;

const SubmitButton = styled(Button)`
  && {
    height: 49px;
    border-radius: 2px;
    background: #211e1a;
    color: #fff;
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    box-shadow: none;

    &:hover {
      background: #39332b;
      box-shadow: none;
    }

    &:disabled {
      background: #8c857c;
      color: #fff;
    }
  }
`;

const ErrorMessage = styled.div`
  margin: 0 0 14px;
  color: #bd3939;
  font-size: 12px;
  text-align: center;
`;

const RegisterText = styled.div`
  margin-top: 25px;
  text-align: center;
  color: #827a71;
  font-size: 12px;

  a {
    margin-inline-start: 4px;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 36px;

  color: #a69b8e;
  font-size: 9px;
  letter-spacing: 0.17em;
`;

const FooterLine = styled.div`
  width: 27px;
  height: 1px;
  background: #e9e3da;
`;
