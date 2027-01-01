
import React, { useState } from "react";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import TextField from "@mui/material/TextField";
import { useFormik } from "formik";
import styled from "styled-components";
import * as Yup from "yup";
import { Link } from "react-router-dom";
import ApiInstance from "../../../common/baseUrl";

function ForgotPassword({ t, show }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(null);

  const validationSchema = Yup.object({
    email: Yup.string()
      .email(t("common.error_invalid_email"))
      .required(t("common.required")),
  });

  const formik = useFormik({
    initialValues: {
      email: "",
    },

    validationSchema,

    onSubmit: async (values) => {
      if (loading) return;

      setLoading(true);
      setMessage("");
      setHasError(null);

      try {
        const response = await ApiInstance.post("/password-reset/", {
          email: values.email,
        });

        if (response.status === 200) {
          setMessage(response.data.message);
          setHasError(false);
        }
      } catch (error) {
        setMessage(
          error.response?.data?.error ||
            t(
              "common.password_reset_error",
              "Something went wrong. Please try again."
            )
        );
        setHasError(true);
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <Wrapper>
      <Card>
        <Header>
          <Eyebrow>ACCOUNT SECURITY</Eyebrow>

          <Heading>
            {t("common.forgot_password", "Forgot password?")}
          </Heading>

          <Description>
            {t("common.password_reset_text")}
          </Description>
        </Header>

        {message && (
          <Feedback $success={hasError === false}>
            {message}
          </Feedback>
        )}

        <Form onSubmit={formik.handleSubmit}>
          <TextField
            fullWidth
            name="email"
            label={t("common.email")}
            type="email"
            value={formik.values.email}
            onChange={(e) => {
              formik.handleChange(e);
              setMessage("");
              setHasError(null);
            }}
            onBlur={formik.handleBlur}
            error={
              formik.touched.email &&
              Boolean(formik.errors.email)
            }
            helperText={
              formik.touched.email &&
              formik.errors.email
            }
            autoComplete="email"
            variant="outlined"
          />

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
              t("common.send_password_reset_link")
            )}
          </SubmitButton>
        </Form>

        <BackToLogin  to="#"
          onClick={(e) => {
            e.preventDefault();
            show("login");
          }}>
          <span aria-hidden="true">←</span>
          {t("common.back_to_sign_in", "Back to Sign In")}
        </BackToLogin>

        <Footer>
          <span>ENOUZA</span>
          <span>Designed for living.</span>
        </Footer>
      </Card>
    </Wrapper>
  );
}

export default ForgotPassword;

// STYLES

const Wrapper = styled.main`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background: #f7f5f0;
`;

const Card = styled.section`
  width: 100%;
  max-width: 460px;
  padding: 48px;
  background: #fff;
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
  gap: 23px;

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

const SubmitButton = styled(Button)`
  && {
    min-height: 51px;
    border-radius: 2px;
    background: #1d1c1a;
    color: #fff;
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

const BackToLogin = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: fit-content;
  margin: 24px auto 0;
  color: #81745f;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-decoration: none;
  transition: color 200ms ease;

  &:hover {
    color: #1d1c1a;
    text-decoration: underline;
    text-underline-offset: 4px;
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
