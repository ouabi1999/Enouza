import React, { useState, useLayoutEffect } from "react";
import styled from "styled-components";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import CircularProgress from "@mui/material/CircularProgress";
import FemaleIcon from "@mui/icons-material/Female";
import MaleIcon from "@mui/icons-material/Male";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import countriesData from "../../../common/countryData.json";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useDispatch } from "react-redux";

import { setSignUp } from "../../features/authSlice";
import ApiInstance from "../../../common/baseUrl";


function SignUpForm({ show, t, i18n }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const isAuth = window.localStorage.getItem("access_token");
  const isRTL = i18n.dir() === "rtl";

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Only allow internal destinations.
  // Fall back to the homepage if no valid destination exists.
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
      navigate("/", { replace: true });
    }
  }, [isAuth, navigate]);

  const genders = [
    { gender: "male", icon: <MaleIcon fontSize="small" /> },
    { gender: "female", icon: <FemaleIcon fontSize="small" /> },
  ];

  const validationSchema = Yup.object({
    firstName: Yup.string()
      .max(15, t("errors.error_max_name_characters"))
      .required(t("errors.please_enter_your_first_name")),

    lastName: Yup.string()
      .max(15, t("errors.error_max_name_characters"))
      .required(t("errors.please_enter_your_last_name")),

    country: Yup.string()
      .required(t("errors.please_enter_your_country")),

    email: Yup.string()
      .email(t("errors.error_invalid_email"))
      .required(t("errors.please_enter_your_email")),

    gender: Yup.string()
      .required(t("errors.error_required_gender")),

    birthDate: Yup.date()
      .required(t("errors.please_enter_your_birthdate"))
      .max(new Date(), t("errors.error_invalid_birthdate")),

    password: Yup.string()
      .required(t("errors.please_enter_your_password"))
      .min(8, t("errors.error_min_password_characters")),
  });

  const formik = useFormik({
    initialValues: {
      firstName: "",
      lastName: "",
      gender: "",
      email: "",
      password: "",
      confirmPassword: "",
      country: "",
      countryCode: window.localStorage.getItem("country") || "ES",
      birthDate: new Date(),
    },

    validationSchema,

    onSubmit: async (values) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await ApiInstance.post("register/", {
          firstName: values.firstName,
          lastName: values.lastName,
          gender: values.gender,
          email: values.email,
          password: values.password,
          country: values.country,
          countryCode: values.countryCode,
        });

        dispatch(setSignUp(response.data));

        navigate(returnTo, { replace: true });
      } catch (err) {
        const status = err.response?.status;

        if (status >= 400 && status < 500) {
          setError("This email address is already registered");
        } else {
          setError("Something went wrong. Please try again.");
        }
      } finally {
        setIsLoading(false);
      }
    },
  });

  if (isAuth !== null) return null;

  return (
    <Form onSubmit={formik.handleSubmit} dir={isRTL ? "rtl" : "ltr"}>

      <BrandHeader>
      <BrandName src="https://res.cloudinary.com/dzpzy1o1y/image/upload/v1798158809/ENOUZA_Ornate_Serif_Wordmark_ekvu9m.png" alt="enouza"/>

        <BrandLine />
        <Eyebrow>{t("common.register")}</Eyebrow>
      </BrandHeader>


      <SubHeading>
        Create your account and discover the ENOUZA collection.
      </SubHeading>

      <Fields>
        <Grid container spacing={2}>

          {/* FIRST NAME */}
          <Grid item xs={12} sm={6}>
            <FieldGroup>
              <FieldLabel htmlFor="firstName">
                {t("common.firstName")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="firstName"
                name="firstName"
                autoComplete="given-name"
                value={formik.values.firstName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.firstName &&
                  Boolean(formik.errors.firstName)
                }
                helperText={
                  formik.touched.firstName && formik.errors.firstName
                }
              />
            </FieldGroup>
          </Grid>

          {/* LAST NAME */}
          <Grid item xs={12} sm={6}>
            <FieldGroup>
              <FieldLabel htmlFor="lastName">
                {t("common.lastName")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="lastName"
                name="lastName"
                autoComplete="family-name"
                value={formik.values.lastName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.lastName &&
                  Boolean(formik.errors.lastName)
                }
                helperText={
                  formik.touched.lastName && formik.errors.lastName
                }
              />
            </FieldGroup>
          </Grid>

          {/* EMAIL */}
          <Grid item xs={12}>
            <FieldGroup>
              <FieldLabel htmlFor="email">
                {t("common.email")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="example@email.com"
                value={formik.values.email}
                onChange={(e) => {
                  setError(null);
                  formik.handleChange(e);
                }}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.email &&
                  Boolean(formik.errors.email)
                }
                helperText={
                  formik.touched.email && formik.errors.email
                }
              />
            </FieldGroup>
          </Grid>

          {/* GENDER */}
          <Grid item xs={12} sm={6}>
            <FieldGroup>
              <FieldLabel htmlFor="gender">
                {t("common.gender")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="gender"
                name="gender"
                select
                value={formik.values.gender}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.gender &&
                  Boolean(formik.errors.gender)
                }
                helperText={
                  formik.touched.gender && formik.errors.gender
                }
              >
                {genders.map((sex) => (
                  <MenuItem key={sex.gender} value={sex.gender}>
                    <GenderOption>
                      {sex.icon}
                      <span>{t(`common.${sex.gender}`)}</span>
                    </GenderOption>
                  </MenuItem>
                ))}
              </StyledTextField>
            </FieldGroup>
          </Grid>

          {/* COUNTRY */}
          <Grid item xs={12} sm={6}>
            <FieldGroup>
              <FieldLabel htmlFor="country">
                {t("common.country")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="country"
                name="country"
                select
                value={formik.values.country}
                onChange={(e) => {
                  const selectedCountry = countriesData.find(
                    (country) => country.label === e.target.value
                  );

                  formik.setFieldValue("country", e.target.value);
                  formik.setFieldValue(
                    "countryCode",
                    selectedCountry?.value || ""
                  );
                  setError(null);
                }}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.country &&
                  Boolean(formik.errors.country)
                }
                helperText={
                  formik.touched.country && formik.errors.country
                }
              >
                {countriesData?.map((country) => (
                  <MenuItem
                    key={country.value}
                    value={country.label}
                  >
                    {country.label}
                  </MenuItem>
                ))}
              </StyledTextField>
            </FieldGroup>
          </Grid>

          {/* PASSWORD */}
          <Grid item xs={12}>
            <FieldGroup>
              <FieldLabel htmlFor="password">
                {t("common.password")}
              </FieldLabel>

              <StyledTextField
                fullWidth
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                value={formik.values.password}
                onChange={(e) => {
                  setError(null);
                  formik.handleChange(e);
                }}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.password &&
                  Boolean(formik.errors.password)
                }
                helperText={
                  formik.touched.password && formik.errors.password
                }
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() =>
                            setShowPassword((prev) => !prev)
                          }
                          onMouseDown={(e) => e.preventDefault()}
                          edge="end"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? (
                            <VisibilityOff />
                          ) : (
                            <Visibility />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </FieldGroup>
          </Grid>

          {/* SERVER ERROR */}
          {error && (
            <Grid item xs={12}>
              <ErrorMessage role="alert">
                {error}
              </ErrorMessage>
            </Grid>
          )}

          {/* SUBMIT */}
          <Grid item xs={12}>
            <SubmitButton
              type="submit"
              variant="contained"
              fullWidth
              disabled={isLoading}
            >
              {isLoading ? (
                <CircularProgress size={21} color="inherit" />
              ) : (
                t("common.create_an_account")
              )}
            </SubmitButton>
          </Grid>

        </Grid>
      </Fields>

      <TermsText>
        {t("common.By_clicking_Sign_up_I_agree_to_the")}{" "}
        <StyledLink to="/terms-of-services">
          {t("policies.termsOfService.title")}
        </StyledLink>
      </TermsText>

      <LoginText>
        {t("common.already_have_an_account")}{" "}
        <StyledLink
          to="#"
          onClick={(e) => {
            e.preventDefault();
            show("login");
          }}
        >
          {t("common.login")}
        </StyledLink>
      </LoginText>
    </Form>
  );
}

export default SignUpForm;


// --------------------------------------------------
// STYLES
// --------------------------------------------------

const Form = styled.form`
  width: 100%;
  max-width: 520px;
  margin: 45px auto;
  padding: 38px 42px 28px;

  display: flex;
  flex-direction: column;

  background: #fff;
  border: 1px solid #eae5dd;
  border-radius: 2px;

  @media (max-width: 560px) {
    width: calc(100% - 32px);
    margin: 24px auto;
    padding: 30px 22px 24px;
  }
`;

const BrandHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 28px;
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
  margin: 12px 0 30px;
  text-align: center;
  color: #8b8278;
  font-size: 13px;
  line-height: 1.7;
`;

const Fields = styled.div`
  width: 100%;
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
    padding: 13px 15px;
    font-size: 16px;
  }

  & .MuiSelect-select {
    min-height: 24px;
    display: flex;
    align-items: center;
  }

  & .MuiFormHelperText-root {
    margin-left: 0;
    margin-right: 0;
    font-size: 11px;
  }
`;

const GenderOption = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const SubmitButton = styled(Button)`
  && {
    height: 49px;
    margin-top: 5px;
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
  color: #bd3939;
  font-size: 12px;
  text-align: center;
`;

const TermsText = styled.div`
  margin-top: 23px;
  text-align: center;
  color: #827a71;
  font-size: 11px;
  line-height: 1.8;
`;

const LoginText = styled.div`
  margin-top: 18px;
  text-align: center;
  color: #827a71;
  font-size: 12px;
`;

const StyledLink = styled(Link)`
  color: #8b7355;
  text-decoration: none;
  font-size: inherit;
  font-weight: 500;
  transition: color 180ms ease;

  &:hover {
    color: #211e1a;
    text-decoration: underline;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 32px;

  color: #a69b8e;
  font-size: 9px;
  letter-spacing: 0.17em;
`;

const FooterLine = styled.div`
  width: 27px;
  height: 1px;
  background: #e9e3da;
`;
