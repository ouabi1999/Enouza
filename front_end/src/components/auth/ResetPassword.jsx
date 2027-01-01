
import React, { useState } from "react";
import axios from "axios";
import styled from "styled-components";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import ApiInstance from "../../../common/baseUrl";

const ResetPassword = () => {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { uidb64, token } = useParams();
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(null);

  const isRTL = i18n.dir() === "rtl";

  const validationSchema = Yup.object({
    newPassword: Yup.string()
      .required(t("errors.please_enter_your_new_password"))
      .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/,
        t("errors.error_weak_password")
      ),

    confirmPassword: Yup.string()
      .required(t("errors.please_confirm_your_password"))
      .oneOf(
        [Yup.ref("newPassword")],
        t("errors.error_password_dont_match")
      ),
  });

  const formik = useFormik({
    initialValues: {
      newPassword: "",
      confirmPassword: "",
    },

    validationSchema,

    onSubmit: async (values) => {
      if (loading) return;

      setLoading(true);
      setMessage("");
      setHasError(null);

      try {
        const response =  ApiInstance.post(
  `/password-reset/confirm/${uidb64}/${token}/`,
  { password: values.newPassword }
);

        if (response.status === 200) {
          setMessage(
            response.data?.message ||
              t("success.password_reset_success", "Your password has been reset successfully.")
          );

          setHasError(false);

          setTimeout(() => {
            window.location.href = "/";
          }, 1200);
        }
      } catch (error) {
        setMessage(
          error.response?.data?.message ||
            t("error.password_reset_error", "Unable to reset your password. Please try again.")
        );

        setHasError(true);
      } finally {
        setLoading(false);
      }
    },
  });

  const clearServerMessage = () => {
    if (hasError !== null) {
      setHasError(null);
      setMessage("");
    }
  };

  const passwordAdornment = (visible, toggle) => (
    <InputAdornment position="end">
      <IconButton
        onClick={toggle}
        edge="end"
        size="small"
        aria-label="Toggle password visibility"
      >
        {visible ? (
          <VisibilityOff />
        ) : (
          <Visibility />
        )}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Wrapper>
      <ResetCard dir={isRTL ? "rtl" : "ltr"}>
        <Header>
          <Heading>
            {t("common.reset_your_password")}
          </Heading>

          <Description>
            {t("common.reset_password_text")}
          </Description>
        </Header>

        {message && (
          <Feedback $success={hasError === false}>
            <span>
              {message}
            </span>
          </Feedback>
        )}

        <Form onSubmit={formik.handleSubmit}>
          <FieldGroup>
            <TextField
              fullWidth
              name="newPassword"
              label={t("common.new_password")}
              type={showNewPassword ? "text" : "password"}
              value={formik.values.newPassword}
              onChange={(e) => {
                formik.handleChange(e);
                clearServerMessage();
              }}
              onBlur={formik.handleBlur}
              error={
                formik.touched.newPassword &&
                Boolean(formik.errors.newPassword)
              }
              helperText={
                formik.touched.newPassword &&
                formik.errors.newPassword
              }
              autoComplete="new-password"
              variant="outlined"
              slotProps={{
                input: {
                  endAdornment: passwordAdornment(
                    showNewPassword,
                    () => setShowNewPassword((prev) => !prev)
                  ),
                },
                inputLabel: {
                  sx: {
                    textAlign: isRTL ? "right" : "left",
                    width: "100%",
                  },
                },
              }}
            />
          </FieldGroup>

          <FieldGroup>
            <TextField
              fullWidth
              name="confirmPassword"
              label={t("common.confirm_password")}
              type={showConfirmPassword ? "text" : "password"}
              value={formik.values.confirmPassword}
              onChange={(e) => {
                formik.handleChange(e);
                clearServerMessage();
              }}
              onBlur={formik.handleBlur}
              error={
                formik.touched.confirmPassword &&
                Boolean(formik.errors.confirmPassword)
              }
              helperText={
                formik.touched.confirmPassword &&
                formik.errors.confirmPassword
              }
              autoComplete="new-password"
              variant="outlined"
              slotProps={{
                input: {
                  endAdornment: passwordAdornment(
                    showConfirmPassword,
                    () => setShowConfirmPassword((prev) => !prev)
                  ),
                },
                inputLabel: {
                  sx: {
                    textAlign: isRTL ? "right" : "left",
                    width: "100%",
                  },
                },
              }}
            />
          </FieldGroup>

          <SubmitButton
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading}
          >
            {loading ? (
              <>
                <CircularProgress size={19} color="inherit" />
                <span>
                  {t("common.loading", "Please wait...")}
                </span>
              </>
            ) : (
              t("common.reset_password")
            )}
          </SubmitButton>
        </Form>

        <Footer>
          <span>ENOUZA</span>
          <span>Designed for living.</span>
        </Footer>
      </ResetCard>
    </Wrapper>
  );
};

export default ResetPassword;

// STYLES

const Wrapper = styled.main`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background: #f7f5f0;
`;

const ResetCard = styled.section`
  width: 100%;
  max-width: 460px;
  padding: 48px;
  background: #ffffff;
  border: 1px solid #eae5dc;
  box-shadow: 0 15px 50px rgba(29, 28, 26, 0.045);

  @media (max-width: 500px) {
    padding: 34px 22px;
  }
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 34px;
`;

const Brand = styled.div`
  color: #1d1c1a;
  font-family: Georgia, serif;
  font-size: 23px;
  font-weight: 600;
  letter-spacing: 0.22em;
  margin-bottom: 34px;
`;

const Eyebrow = styled.div`
  color: #a58a66;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.2em;
  margin-bottom: 13px;
`;

const Heading = styled.h1`
  margin: 0;
  color: #1d1c1a;
  font-family: Georgia, serif;
  font-size: clamp(26px, 5vw, 34px);
  font-weight: 400;
  line-height: 1.25;
`;

const Description = styled.p`
  margin: 14px 0 0;
  color: #827d75;
  font-size: 14px;
  line-height: 1.8;
`;

const Feedback = styled.div`
  padding: 13px 15px;
  margin-bottom: 22px;
  border: 1px solid
    ${({ $success }) => ($success ? "#d5e5d7" : "#edd4d0")};
  background: ${({ $success }) => ($success ? "#f5faf5" : "#fdf6f5")};
  color: ${({ $success }) => ($success ? "#426b49" : "#a34d43")};
  font-size: 13px;
  line-height: 1.6;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 21px;

  .MuiOutlinedInput-root {
    border-radius: 2px;
    background: #fff;
    font-size: 14px;

    fieldset {
      border-color: #e5e0d8;
    }

    &:hover fieldset {
      border-color: #b39a76;
    }

    &.Mui-focused fieldset {
      border-color: #a58a66;
      border-width: 1px;
    }
  }

  .MuiInputLabel-root {
    color: #827d75;
    font-size: 14px;
  }

  .MuiInputLabel-root.Mui-focused {
    color: #a58a66;
  }

  .MuiFormHelperText-root {
    margin-left: 2px;
    margin-right: 2px;
    font-size: 11px;
  }
`;

const FieldGroup = styled.div`
  width: 100%;
`;

const SubmitButton = styled(Button)`
  && {
    min-height: 51px;
    margin-top: 5px;
    border-radius: 2px;
    background: #1d1c1a;
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    box-shadow: none;
    display: flex;
    align-items: center;
    gap: 10px;
    transition: background 200ms ease;

    &:hover {
      background: #39352f;
      box-shadow: none;
    }

    &:disabled {
      background: #77716a;
      color: #fff;
    }
  }
`;

const Footer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border-top: 1px solid #eeeae4;
  margin-top: 35px;
  padding-top: 20px;
  color: #a19a90;
  font-size: 10px;
  letter-spacing: 0.06em;

  span:first-child {
    color: #81745f;
    letter-spacing: 0.16em;
    font-weight: 600;
  }
`;
