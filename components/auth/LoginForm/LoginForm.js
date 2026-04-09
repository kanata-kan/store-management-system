/**
 * LoginForm Component
 *
 * Reusable login form component.
 * Handles form state, client-side UX validation, and API integration.
 * No business logic in components - all operations server-side.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { fadeIn, slideUp } from "@/components/motion";
import { AppIcon } from "@/components/ui/icon";
import { Button } from "@/components/ui";
import LoginFormFields from "./LoginFormFields.js";
import { RateLimitError, AccountLockedError, AttemptCounter } from "../errors";

const FormContainer = styled.form`
  ${fadeIn}
  width: 100%;
  position: relative;
  z-index: 1;
`;

const GlobalError = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  ${slideUp}
  
  /* Mobile-first: Optimize error display for mobile */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm} ${(props) => props.theme.spacing.md};
    font-size: ${(props) => props.theme.typography.fontSize.sm};
    margin-bottom: ${(props) => props.theme.spacing.md};
    line-height: 1.5;
    min-height: 44px; /* Ensure touch-friendly height */
  }
`;

const SubmitButton = styled(Button)`
  width: 100%;
  margin-top: ${(props) => props.theme.spacing.md};
  
  /* Mobile-first: Ensure button is 52px+ height and full width */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 52px;
    font-size: 1rem; /* Prevent iOS zoom */
    font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  }
`;

/**
 * LoginForm Component
 * @param {Object} props
 * @param {Function} props.onSubmit - Submit handler (formData: { email, password }) => Promise<void>
 * @param {boolean} props.isLoading - Whether form is submitting
 * @param {Object} props.serverErrors - Server-side errors { email?: string, password?: string, global?: string, errorCode?: string, rateLimit?: Object, accountLocked?: Object, attemptsRemaining?: number }
 * @param {number} props.failedAttempts - Number of failed login attempts
 */
export default function LoginForm({ onSubmit, isLoading = false, serverErrors = {}, failedAttempts = 0 }) {
  const [values, setValues] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Update errors when serverErrors change
  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      setErrors(serverErrors);
      const hasFieldErrors = Object.keys(serverErrors).some(
        (key) => key !== "global" && serverErrors[key]
      );
      setGlobalError(serverErrors.global || (!hasFieldErrors && serverErrors.message));
    }
  }, [serverErrors]);

  const handleFieldChange = (field, value) => {
    setValues((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
    if (globalError) {
      setGlobalError(null);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!values.email || values.email.trim().length === 0) {
      newErrors.email = "L'email est requis.";
    } else if (!/^\S+@\S+\.\S+$/.test(values.email)) {
      newErrors.email = "L'email doit être une adresse email valide.";
    }

    // Password validation
    if (!values.password || values.password.length === 0) {
      newErrors.password = "Le mot de passe est requis.";
    } else if (values.password.length < 6) {
      newErrors.password = "Le mot de passe doit contenir au moins 6 caractères.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({});
    setGlobalError(null);

    if (!validateForm()) {
      return;
    }

    try {
      const formData = {
        email: values.email.trim().toLowerCase(),
        password: values.password,
      };

      await onSubmit(formData);
    } catch (err) {
      console.error("Form submit error:", err);
    }
  };

  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  // Determine error type and render appropriate component
  const errorCode = serverErrors.errorCode;
  const isRateLimited = errorCode === "RATE_LIMIT_EXCEEDED";
  const isAccountLocked = errorCode === "ACCOUNT_LOCKED";
  const isInvalidCredentials = errorCode === "INVALID_CREDENTIALS";
  const attemptsRemaining = serverErrors.attemptsRemaining !== undefined 
    ? serverErrors.attemptsRemaining 
    : (5 - failedAttempts);
  
  // Disable form if rate limited or account locked
  const isFormDisabled = isRateLimited || isAccountLocked || isLoading;

  return (
    <FormContainer onSubmit={handleSubmit}>
      {/* Rate Limit Error */}
      {isRateLimited && serverErrors.rateLimit && (
        <RateLimitError
          message={globalError || "Trop de tentatives de connexion. Veuillez réessayer plus tard."}
          retryAfter={serverErrors.rateLimit.retryAfter}
          remaining={serverErrors.rateLimit.remaining}
        />
      )}

      {/* Account Locked Error */}
      {isAccountLocked && serverErrors.accountLocked && (
        <AccountLockedError
          message={globalError || "Compte temporairement verrouillé."}
          minutesRemaining={serverErrors.accountLocked.minutesRemaining}
        />
      )}

      {/* Generic Error (for non-security errors) */}
      {globalError && !isRateLimited && !isAccountLocked && (
        <GlobalError role="alert">
          <AppIcon name="warning" size="sm" color="error" />
          <span>{globalError}</span>
        </GlobalError>
      )}

      {/* Attempt Counter (show when invalid credentials but not locked/rate limited) */}
      {isInvalidCredentials && attemptsRemaining > 0 && attemptsRemaining < 5 && (
        <AttemptCounter attemptsRemaining={attemptsRemaining} maxAttempts={5} />
      )}

      <LoginFormFields
        values={values}
        onChange={handleFieldChange}
        errors={errors}
        disabled={isFormDisabled}
        showPassword={showPassword}
        onTogglePassword={handleTogglePassword}
      />

      <SubmitButton type="submit" variant="primary" size="lg" disabled={isFormDisabled}>
        {isLoading ? (
          <>
            <AppIcon name="loader" size="sm" color="surface" spinning />
            Connexion en cours...
          </>
        ) : (
          <>
            <AppIcon name="log-in" size="sm" color="surface" />
            Se connecter
          </>
        )}
      </SubmitButton>
    </FormContainer>
  );
}

