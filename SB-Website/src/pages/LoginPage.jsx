// src/pages/LoginPage.jsx
import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import { Phone, ArrowRight, ShieldCheck, ArrowLeft, CheckCircle2, User, Mail, AlertTriangle } from "lucide-react";
import CuteLoader from "../components/CuteLoader";
import { firePartyPopper, fireMiniSparkles } from "../utils/confetti";

export default function LoginPage() {
  const { loginWithPhone, user, logout, showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect destination after login (e.g., checkout or profile)
  const queryParams = new URLSearchParams(location.search);
  const redirectTarget = queryParams.get("redirect") || "/";

  useEffect(() => {
    if (user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  // Step 1: Phone input | Step 2: OTP verification | Step 3: Mandatory Name & Email onboarding
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pop-up Modal State
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [pendingTarget, setPendingTarget] = useState("/");

  const otpInputsRef = useRef([]);
  const cardContainerRef = useRef(null);
  const modalContainerRef = useRef(null);

  // Lock background scroll when warning modal is open
  useEffect(() => {
    if (showWarningModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showWarningModal]);

  // Intercept any click outside the login card when user is on the login page
  useEffect(() => {
    const handleGlobalClickCapture = (e) => {
      // Allow clicks inside the active login card or inside the warning modal
      if (
        (cardContainerRef.current && cardContainerRef.current.contains(e.target)) ||
        (modalContainerRef.current && modalContainerRef.current.contains(e.target))
      ) {
        return;
      }

      // Check if user clicked on any link or button outside (e.g. Navbar categories, Track Orders, Logo, Footer links)
      const clickedElement = e.target.closest("a, button");
      if (clickedElement) {
        e.preventDefault();
        e.stopPropagation();

        // Detect destination route
        let destination = clickedElement.getAttribute("href");
        if (!destination) {
          // If a button or something without href was clicked, default to previous/home
          destination = "/";
        }
        setPendingTarget(destination);
        setShowWarningModal(true);
      }
    };

    window.addEventListener("click", handleGlobalClickCapture, true);
    return () => {
      window.removeEventListener("click", handleGlobalClickCapture, true);
    };
  }, []);

  // Intercept browser Back button on login page
  useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
      setPendingTarget(redirectTarget || "/");
      setShowWarningModal(true);
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [redirectTarget]);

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
      if (check && check.registered && check.status && check.status !== "active") {
        setIsSubmitting(false);
        setError(`Your account is ${check.status}. Please contact support.`);
        return;
      }
    } catch {}

    setIsSubmitting(false);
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

    setIsSubmitting(true);
    try {
      const check = await apiFetch(`/auth/check-phone?phone=${encodeURIComponent(phone)}`);
      if (check && check.registered) {
        if (check.status && check.status !== "active") {
          setIsSubmitting(false);
          setError(`Your account is ${check.status}. Please contact support.`);
          return;
        }
        // Existing active user: log in directly without asking Name & Email again
        loginWithPhone(`+91 ${phone}`);
        setIsSubmitting(false);
        setError("");
        fireMiniSparkles(0.5, 0.4);
        navigate(redirectTarget, { replace: true });
        return;
      }
    } catch { }

    setIsSubmitting(false);
    // New user: move to profile details step (Name and Email required)
    setStep(3);
    setError("");
    fireMiniSparkles(0.5, 0.4);
    showToast("OTP verified! Please complete your name & email. ✨");
  };

  const handleCompleteOnboarding = (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Full Name is required.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("A valid Email Address is required.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const cleanPhone = phone.replace(/\D/g, "");
      const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : `+${cleanPhone}`;
      loginWithPhone(formattedPhone, fullName.trim(), email.trim());
      setIsSubmitting(false);
      firePartyPopper();
      navigate(redirectTarget);
    }, 500);
  };

  // Modal Action 1: Discard Login & Navigate to the page user clicked on
  const handleDiscardAndRedirect = () => {
    setShowWarningModal(false);
    logout(); // Ensure user is not logged in
    if (pendingTarget.startsWith("http")) {
      window.location.href = pendingTarget;
    } else {
      navigate(pendingTarget);
    }
  };

  // Modal Action 2: Stay on login page to complete details
  const handleStayOnPage = () => {
    setShowWarningModal(false);
  };

  // If already logged in with complete profile, redirect right away
  if (user && user.isProfileComplete && step !== 3) {
    navigate(redirectTarget);
    return null;
  }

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
        ref={cardContainerRef}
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
            {step === 1 ? "📱" : step === 2 ? "🔐" : "👤"}
          </div>
          <h1 style={{ fontSize: "1.75rem", color: "#fff", marginBottom: "0.5rem" }}>
            {step === 1 ? "Login with Mobile" : step === 2 ? "Verify Mobile OTP" : "Complete Your Profile"}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5 }}>
            {step === 1 ? (
              redirectTarget === "/checkout"
                ? "Enter your mobile number to quickly proceed with your order checkout."
                : "Enter your mobile number to access your orders. Quick and secure."
            ) : step === 2 ? (
              <span>
                Enter the 4-digit code sent to <strong style={{ color: "#fff" }}>+91 {phone}</strong>
              </span>
            ) : (
              <span>
                Please provide your full name and email to finish logging in.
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
                  <span>Send OTP</span>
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
              {isSubmitting ? <CuteLoader inline size="small" text="Saving Profile..." /> : "Save Details & Continue"}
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

      {/* Pop-up Modal shown whenever user clicks anywhere outside on login page */}
      {showWarningModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleStayOnPage();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.65)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            zIndex: 99999,
            padding: "1.5rem"
          }}
        >
          <div
            ref={modalContainerRef}
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "400px",
              borderRadius: "20px",
              padding: "1.75rem 1.5rem",
              background: "linear-gradient(145deg, #131b2e 0%, #1a233a 100%)",
              border: "1px solid rgba(244, 63, 94, 0.4)",
              boxShadow: "0 25px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(244, 63, 94, 0.2)",
              textAlign: "center",
              animation: "fadeInDown 0.2s ease"
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "rgba(244, 63, 94, 0.15)",
                border: "1px solid rgba(244, 63, 94, 0.35)",
                display: "grid",
                placeItems: "center",
                color: "#fb7185",
                margin: "0 auto 0.9rem"
              }}
            >
              <AlertTriangle size={24} />
            </div>

            <h3 style={{ color: "#fff", fontSize: "1.15rem", marginBottom: "0.4rem", fontWeight: 700 }}>
              Leave without logging in?
            </h3>
            <p style={{ color: "#94a3b8", fontSize: "0.85rem", lineHeight: 1.5, marginBottom: "1.4rem" }}>
              Your details won't be saved if you leave now. Would you like to stay and finish, or continue anyway?
            </p>

            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
              {/* Option 1: Leave / Discard */}
              <button
                type="button"
                onClick={handleDiscardAndRedirect}
                style={{
                  flex: 1,
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  color: "#cbd5e1",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "10px",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(244, 63, 94, 0.15)";
                  e.currentTarget.style.borderColor = "rgba(244, 63, 94, 0.35)";
                  e.currentTarget.style.color = "#f87171";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
                  e.currentTarget.style.color = "#cbd5e1";
                }}
              >
                Leave Page
              </button>

              {/* Option 2: Stay & Complete */}
              <button
                type="button"
                onClick={handleStayOnPage}
                style={{
                  flex: 1,
                  background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  border: "none",
                  color: "#fff",
                  padding: "0.6rem 0.85rem",
                  borderRadius: "10px",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 2px 10px rgba(16, 185, 129, 0.3)",
                  transition: "all 0.2s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = "0.92";
                  e.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = "1";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                Stay &amp; Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
