// src/pages/LoginPage.jsx
import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import { Phone, ArrowRight, ShieldCheck, ArrowLeft, CheckCircle2, User, Mail, AlertTriangle, Lock, Eye, EyeOff } from "lucide-react";
import CuteLoader from "../components/CuteLoader";
import { firePartyPopper, fireMiniSparkles } from "../utils/confetti";

export default function LoginPage() {
  const { loginWithPhone, user, logout, showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect destination after login (e.g., checkout or profile)
  const queryParams = new URLSearchParams(location.search);
  const rawRedirect = queryParams.get("redirect") || "/";
  const redirectTarget = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/";

  // Step 1: Phone | Step 2: OTP | Step 3: Register (Name, Email, Password) | "password": Login Password | "reset": Change Password
  const [step, setStep] = useState(1);
  const [otpMode, setOtpMode] = useState("register"); // "register" | "forgot"
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingNavUrl, setPendingNavUrl] = useState(null);

  const otpInputsRef = useRef([]);

  useEffect(() => {
    if (user && step !== 3) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, step, navigate, redirectTarget]);

  // Auto-focus next OTP digit input
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError("");

    if (value && index < 3) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const hasUnsavedLoginInput = Boolean(
    phone.trim() ||
    otp.some(Boolean) ||
    fullName.trim() ||
    email.trim() ||
    regPassword ||
    loginPassword ||
    newPassword ||
    confirmPassword
  );

  useEffect(() => {
    if (user) return;
    const handleDocumentClick = (e) => {
      const anchor = e.target.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("/login") || anchor.target === "_blank") return;
      e.preventDefault();
      e.stopPropagation();
      setPendingNavUrl(href);
    };
    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, [user]);

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, "");

    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const check = await apiFetch(`/auth/check-phone?phone=${encodeURIComponent(cleanPhone)}`);
      if (check && check.registered) {
        if (check.status && check.status !== "active") {
          setIsSubmitting(false);
          setError(`Your account is ${check.status}. Please contact support.`);
          return;
        }
        // Registered user -> go to Password login screen
        setIsSubmitting(false);
        setLoginPassword("");
        setShowPassword(false);
        setStep("password");
        return;
      }
    } catch { }

    // Not registered -> go to OTP screen for registration
    setIsSubmitting(false);
    setOtpMode("register");
    setOtp(["", "", "", ""]);
    setStep(2);
    showToast("Demo OTP sent! Use: 1111 ✨");
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const enteredOtp = otp.join("");

    if (enteredOtp.length < 4) {
      setError("Please enter the complete 4-digit OTP.");
      return;
    }

    // Demo OTP check: 1111
    if (enteredOtp !== "1111") {
      setError("Invalid OTP! Please enter demo OTP: 1111");
      return;
    }

    if (otpMode === "forgot") {
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setError("");
      setStep("reset");
      fireMiniSparkles(0.5, 0.4);
      showToast("OTP verified! Set your new password. ✨");
      return;
    }

    // New user registration: move to profile details + password step
    setStep(3);
    setError("");
    fireMiniSparkles(0.5, 0.4);
    showToast("OTP verified! Please complete your details. ✨");
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Full Name is required.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("A valid Email Address is required.");
      return;
    }
    if (!regPassword) {
      setError("Enter the password.");
      return;
    }
    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : `+${cleanPhone}`;
    const res = await loginWithPhone(formattedPhone, fullName.trim(), email.trim(), "", regPassword);
    setIsSubmitting(false);
    if (!res?.ok) {
      setError(res?.error || "Registration failed. Please try again.");
      return;
    }
    firePartyPopper();
    navigate(redirectTarget, { replace: true });
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!loginPassword) {
      setError("Enter the password.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    const cleanPhone = phone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : `+${cleanPhone}`;
    const res = await loginWithPhone(formattedPhone, "", "", "", loginPassword);
    setIsSubmitting(false);
    if (!res?.ok) {
      setError(res?.error || "Incorrect password. Please try again.");
      return;
    }
    fireMiniSparkles(0.5, 0.4);
    navigate(redirectTarget, { replace: true });
  };

  const handleForgotPasswordClick = () => {
    setOtpMode("forgot");
    setOtp(["", "", "", ""]);
    setError("");
    setStep(2);
    showToast("Demo OTP sent! Use: 1111 ✨");
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword) {
      setError("Enter the new password.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!confirmPassword) {
      setError("Enter the confirm password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const cleanPhone = phone.replace(/\D/g, "");
      const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : `+${cleanPhone}`;
      await apiFetch("/auth/customer/reset-password", {
        method: "POST",
        body: JSON.stringify({ phone: formattedPhone, newPassword }),
      });
      setIsSubmitting(false);
      setLoginPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStep("password");
      showToast("Password changed successfully! Please login. ✨");
    } catch (err) {
      setIsSubmitting(false);
      setError(err?.message || "Failed to update password.");
    }
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        minHeight: "75vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
        position: "relative"
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: "100%",
          maxWidth: "460px",
          borderRadius: "24px",
          padding: "2.5rem 2rem",
          background: "linear-gradient(145deg, rgba(15, 20, 36, 0.95), rgba(20, 27, 48, 0.95))",
          border: "1px solid rgba(139, 92, 246, 0.3)",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(139, 92, 246, 0.15)",
          position: "relative",
          zIndex: 10
        }}
      >
        {/* Brand Icon Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
              display: "grid",
              placeItems: "center",
              fontSize: "1.75rem",
              color: "#fff",
              margin: "0 auto 1.25rem",
              boxShadow: "0 0 25px rgba(139, 92, 246, 0.5)"
            }}
          >
            {step === 1 ? "📱" : step === 2 ? "🔐" : step === "password" ? "🔑" : step === "reset" ? "🛡️" : "👤"}
          </div>
          <h1 style={{ fontSize: "1.75rem", color: "#fff", marginBottom: "0.5rem" }}>
            {step === 1
              ? "Login with Mobile"
              : step === 2
                ? "Verify Mobile OTP"
                : step === "password"
                  ? "Enter Password"
                  : step === "reset"
                    ? "Change Password"
                    : "Complete Your Profile"}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5 }}>
            {step === 1 ? (
              redirectTarget === "/checkout"
                ? "Enter your mobile number to quickly proceed with your order checkout."
                : "Enter your mobile number to access your orders. Quick and secure."
            ) : step === 2 ? (
              <span>
                Enter the 4-digit code sent to <strong style={{ color: "#fff" }}>+91 ******{phone.slice(-4)}</strong>
              </span>
            ) : step === "password" ? (
              <span>
                Welcome back! Enter password for <strong style={{ color: "#fff" }}>+91 ******{phone.slice(-4)}</strong>
              </span>
            ) : step === "reset" ? (
              <span>
                Create a new password (minimum 6 characters) for <strong style={{ color: "#fff", whiteSpace: "nowrap" }}>+91 ******{phone.slice(-4)}</strong>
              </span>
            ) : (
              <span>
                Please provide your full name, email, and password to finish signing up.
              </span>
            )}
          </p>
        </div>

        {/* STEP 1: Phone Input Form */}
        {step === 1 && (
          <form onSubmit={handlePhoneSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                  marginBottom: "0.5rem"
                }}
              >
                Mobile Number
              </label>
              <div style={{ position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    left: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#a78bfa",
                    fontWeight: 700,
                    fontSize: "0.95rem"
                  }}
                >
                  <Phone size={16} />
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  maxLength="10"
                  placeholder="Enter 10-digit number"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    if (error) setError("");
                  }}
                  required
                  style={{
                    width: "100%",
                    height: "48px",
                    padding: "0.6rem 1rem 0.6rem 5.2rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: error ? "1.5px solid #f87171" : "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "1.05rem",
                    letterSpacing: "1px",
                    fontWeight: 600,
                    outline: "none",
                    transition: "all 0.2s ease"
                  }}
                />
              </div>
              {error && (
                <span style={{ display: "block", color: "#f87171", fontSize: "0.8rem", marginTop: "0.4rem" }}>
                  ⚠️ {error}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{
                width: "100%",
                padding: "0.9rem",
                fontSize: "1rem",
                justifyContent: "center",
                marginTop: "0.5rem"
              }}
            >
              {isSubmitting ? (
                <CuteLoader inline size="small" text="Sending OTP..." />
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: 4-Digit OTP Verification Form */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Demo Hint Banner */}
            <div
              style={{
                padding: "0.65rem 0.9rem",
                borderRadius: "10px",
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px dashed rgba(16, 185, 129, 0.4)",
                color: "#34d399",
                fontSize: "0.85rem",
                textAlign: "center",
                fontWeight: 600
              }}
            >
              ⚡ Demo OTP: <strong style={{ fontSize: "1rem", letterSpacing: "2px" }}>1111</strong>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                  marginBottom: "0.75rem",
                  textAlign: "center"
                }}
              >
                Enter 4-Digit OTP
              </label>

              {/* 4 Separate 3D Glowing OTP Boxes */}
              <div style={{ display: "flex", justifyContent: "center", gap: "clamp(8px, 3vw, 14px)", perspective: "800px" }}>
                {[0, 1, 2, 3].map((idx) => {
                  const isFilled = Boolean(otp[idx]);
                  return (
                    <input
                      key={idx}
                      ref={(el) => (otpInputsRef.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength="1"
                      value={otp[idx]}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className={isFilled ? "animate-otp-pop" : ""}
                      style={{
                        width: "clamp(48px, 14vw, 58px)",
                        height: "clamp(54px, 16vw, 64px)",
                        borderRadius: "14px",
                        background: isFilled
                          ? "linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(6, 182, 212, 0.25) 100%)"
                          : "rgba(255, 255, 255, 0.05)",
                        border: error
                          ? "2px solid #f87171"
                          : isFilled
                            ? "2px solid #a78bfa"
                            : "1.5px solid rgba(255, 255, 255, 0.12)",
                        color: "#fff",
                        fontSize: "1.6rem",
                        fontWeight: 900,
                        textAlign: "center",
                        outline: "none",
                        boxShadow: isFilled
                          ? "0 10px 25px rgba(139, 92, 246, 0.4), 0 0 15px rgba(56, 189, 248, 0.3)"
                          : "0 4px 10px rgba(0, 0, 0, 0.3)",
                        transform: isFilled ? "translateY(-4px) scale(1.04)" : "none",
                        transition: "all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)"
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "var(--accent-purple-light)";
                        e.target.style.boxShadow = "0 0 20px rgba(139, 92, 246, 0.6)";
                        e.target.style.transform = "translateY(-3px) scale(1.05)";
                      }}
                      onBlur={(e) => {
                        if (!isFilled) {
                          e.target.style.borderColor = "rgba(255, 255, 255, 0.12)";
                          e.target.style.boxShadow = "0 4px 10px rgba(0, 0, 0, 0.3)";
                          e.target.style.transform = "none";
                        }
                      }}
                    />
                  );
                })}
              </div>

              {error && (
                <span style={{ display: "block", color: "#f87171", fontSize: "0.82rem", marginTop: "0.75rem", textAlign: "center" }}>
                  ⚠️ {error}
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "0.5rem" }}>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp(["", "", "", ""]);
                  setError("");
                }}
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
                title="Change mobile number"
              >
                <ArrowLeft size={18} />
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary"
                style={{
                  flex: 1,
                  padding: "0.85rem",
                  fontSize: "1rem",
                  justifyContent: "center"
                }}
              >
                {isSubmitting ? (
                  <CuteLoader inline size="small" text="Verifying..." />
                ) : (
                  <>
                    <span>Verify &amp; Continue</span>
                    <CheckCircle2 size={18} />
                  </>
                )}
              </button>
            </div>

            <div style={{ textAlign: "center", marginTop: "0.25rem" }}>
              <button
                type="button"
                onClick={() => {
                  setOtp(["1", "1", "1", "1"]);
                  setError("");
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#a78bfa",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  textDecoration: "underline"
                }}
              >
                Auto-fill demo OTP (1111)
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Mandatory Full Name & Email Onboarding */}
        {step === 3 && (
          <form onSubmit={handleCompleteOnboarding} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div style={{ padding: "0.6rem 0.9rem", borderRadius: "10px", background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.3)", fontSize: "0.82rem", color: "#e2e8f0" }}>
              📱 Verified Mobile: <strong style={{ color: "#fff", letterSpacing: "0.5px" }}>+91 {"•".repeat(Math.max(0, phone.replace(/\D/g, "").length - 4))}{phone.slice(-4)}</strong>
            </div>

            {/* Mandatory Full Name */}
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                Full Name <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <User size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError("");
                  }}
                  required
                  style={{
                    width: "100%",
                    height: "46px",
                    padding: "0.6rem 1rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    outline: "none"
                  }}
                />
              </div>
            </div>

            {/* Mandatory Email */}
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                Email Address <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Mail size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="email"
                  placeholder="e.g. john@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  required
                  style={{
                    width: "100%",
                    height: "46px",
                    padding: "0.6rem 1rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    outline: "none"
                  }}
                />
              </div>
            </div>

            {/* Password for New Registration */}
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                Password <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  value={regPassword}
                  onChange={(e) => {
                    setRegPassword(e.target.value);
                    if (error) setError("");
                  }}
                  style={{
                    width: "100%",
                    height: "46px",
                    padding: "0.6rem 2.75rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    outline: "none"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <span style={{ display: "block", color: "#f87171", fontSize: "0.82rem" }}>
                ⚠️ {error}
              </span>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-emerald"
              style={{
                width: "100%",
                padding: "0.9rem",
                fontSize: "1rem",
                justifyContent: "center",
                marginTop: "0.5rem"
              }}
            >
              {isSubmitting ? <CuteLoader inline size="small" text="Creating Account..." /> : "Save Details & Continue"}
            </button>
          </form>
        )}

        {/* STEP "password": Registered User Password Login */}
        {step === "password" && (
          <form onSubmit={handlePasswordLogin} style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.45rem" }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a78bfa" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (error) setError("");
                  }}
                  style={{
                    width: "100%",
                    height: "48px",
                    padding: "0.6rem 2.75rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: error ? "1.5px solid #f87171" : "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.98rem",
                    outline: "none"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {error && (
                <span style={{ display: "block", color: "#f87171", fontSize: "0.82rem", marginTop: "0.45rem" }}>
                  ⚠️ {error}
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "#fff",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary"
                style={{ flex: 1, padding: "0.9rem", fontSize: "1rem", justifyContent: "center" }}
              >
                {isSubmitting ? <CuteLoader inline size="small" text="Signing in..." /> : "Login"}
              </button>
            </div>

            <div style={{ textAlign: "center", marginTop: "0.25rem" }}>
              <button
                type="button"
                onClick={handleForgotPasswordClick}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#a78bfa",
                  fontSize: "0.86rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  textDecoration: "underline"
                }}
              >
                Forgot Password?
              </button>
            </div>
          </form>
        )}

        {/* STEP "reset": Change Password (New Password & Confirm New Password) */}
        {step === "reset" && (
          <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                New Password <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a78bfa" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError("");
                  }}
                  style={{
                    width: "100%",
                    height: "46px",
                    padding: "0.6rem 2.75rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    outline: "none"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "0.4rem" }}>
                Confirm New Password <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#a78bfa" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError("");
                  }}
                  style={{
                    width: "100%",
                    height: "46px",
                    padding: "0.6rem 2.75rem 0.6rem 2.6rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1.5px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    outline: "none"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <span style={{ display: "block", color: "#f87171", fontSize: "0.82rem" }}>
                ⚠️ {error}
              </span>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-emerald"
              style={{ width: "100%", padding: "0.9rem", fontSize: "1rem", justifyContent: "center", marginTop: "0.25rem" }}
            >
              {isSubmitting ? <CuteLoader inline size="small" text="Updating Password..." /> : "Update Password"}
            </button>
          </form>
        )}

        {/* Security & Benefits Badge */}
        <div
          style={{
            marginTop: "2rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            color: "var(--text-muted)",
            fontSize: "0.8rem"
          }}
        >
          <ShieldCheck size={16} color="#34d399" />
          <span>Secure authentication. Your privacy is 100% protected.</span>
        </div>
      </div>

      {/* Leave Login Confirmation Modal */}
      {pendingNavUrl && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.7)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
          }}
          onClick={() => setPendingNavUrl(null)}
        >
          <div
            className="glass-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "400px",
              borderRadius: "20px",
              padding: "1.75rem",
              background: "linear-gradient(145deg, rgba(15, 20, 36, 0.98), rgba(20, 27, 48, 0.98))",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7)",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "2.25rem", marginBottom: "0.75rem" }}>⚠️</div>
            <h3 style={{ color: "#fff", fontSize: "1.2rem", marginBottom: "0.5rem" }}>
              Leave Login?
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
              You are in the middle of signing in. Do you want to stay and complete it, or leave this page?
            </p>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setPendingNavUrl(null)}
                style={{ flex: 1, padding: "0.75rem", justifyContent: "center" }}
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingNavUrl;
                  setPendingNavUrl(null);
                  navigate(target);
                }}
                style={{
                  flex: 1,
                  padding: "0.75rem",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Leave Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
