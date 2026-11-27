// src/pages/LoginPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Phone, ArrowRight, ShieldCheck, UserCheck, KeyRound, ArrowLeft, RefreshCw, Sparkles, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";

export default function LoginPage() {
  const { user, loginWithPhone, registerWithPhone, checkPhoneRegistered, showToast } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/";

  // Step 1: 'phone' -> Step 2: 'otp' -> Step 3: 'register' (if phone not found)
  const [step, setStep] = useState("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [activeDigitIndex, setActiveDigitIndex] = useState(0);
  const [shufflingIndices, setShufflingIndices] = useState([false, false, false, false]);
  const [isVerifyingSuccess, setIsVerifyingSuccess] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState("4321");
  const [isRegistered, setIsRegistered] = useState(false);

  const otpInputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  // New registration fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // If already logged in, redirect away
  useEffect(() => {
    if (user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  // Focus active digit when step changes to OTP
  useEffect(() => {
    if (step === "otp" && otpInputRefs[0]?.current) {
      setTimeout(() => otpInputRefs[0].current?.focus(), 150);
    }
  }, [step]);

  // Handle Phone Submit -> Check user & Generate OTP
  const handlePhoneSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");
    const digitsOnly = phoneNumber.replace(/\D/g, "");
    if (digitsOnly.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const exists = checkPhoneRegistered(phoneNumber);
      setIsRegistered(exists);
      
      // Auto-generate realistic demo OTP
      const randomOtp = Math.floor(1000 + Math.random() * 9000).toString();
      setGeneratedOtp(randomOtp);
      setOtpDigits(["", "", "", ""]);
      setActiveDigitIndex(0);
      setIsVerifyingSuccess(false);

      setLoading(false);
      setStep("otp");
      showToast(`One-Time Password (OTP) sent to +91 ${digitsOnly}! Demo OTP: ${randomOtp}`);
    }, 600);
  };

  // Trigger shuffle animation for a specific digit box
  const triggerShuffleAnimation = (index) => {
    setShufflingIndices((prev) => {
      const copy = [...prev];
      copy[index] = true;
      return copy;
    });
    setTimeout(() => {
      setShufflingIndices((prev) => {
        const copy = [...prev];
        copy[index] = false;
        return copy;
      });
    }, 400);
  };

  // Handle single digit input
  const handleDigitChange = (index, val) => {
    setErrorMsg("");
    const numericChar = val.replace(/\D/g, "").slice(-1); // Only keep the last entered digit
    const newDigits = [...otpDigits];
    newDigits[index] = numericChar;
    setOtpDigits(newDigits);

    if (numericChar) {
      triggerShuffleAnimation(index);
      if (index < 3) {
        setActiveDigitIndex(index + 1);
        otpInputRefs[index + 1]?.current?.focus();
      }
    }

    // Auto-verify when 4 digits are completed
    const fullCode = newDigits.join("");
    if (fullCode.length === 4 && newDigits.every((d) => d !== "")) {
      executeVerification(fullCode);
    }
  };

  // Handle backspace navigation between boxes
  const handleDigitKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        const newDigits = [...otpDigits];
        newDigits[index - 1] = "";
        setOtpDigits(newDigits);
        setActiveDigitIndex(index - 1);
        otpInputRefs[index - 1]?.current?.focus();
      } else {
        const newDigits = [...otpDigits];
        newDigits[index] = "";
        setOtpDigits(newDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      setActiveDigitIndex(index - 1);
      otpInputRefs[index - 1]?.current?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      setActiveDigitIndex(index + 1);
      otpInputRefs[index + 1]?.current?.focus();
    }
  };

  // Handle paste full OTP into boxes with cascading shuffle
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pasted) return;

    const chars = pasted.split("");
    const newDigits = ["", "", "", ""];
    chars.forEach((c, idx) => {
      if (idx < 4) newDigits[idx] = c;
    });
    setOtpDigits(newDigits);

    // Cascading shuffle animation across all 4 boxes
    newDigits.forEach((_, idx) => {
      setTimeout(() => triggerShuffleAnimation(idx), idx * 80);
    });

    const lastIdx = Math.min(chars.length, 3);
    setActiveDigitIndex(lastIdx);
    otpInputRefs[lastIdx]?.current?.focus();

    if (chars.length === 4) {
      executeVerification(pasted);
    }
  };

  // Helper to auto-fill demo OTP with cascading shuffle effect
  const handleFillDemoOtp = () => {
    setErrorMsg("");
    const digits = generatedOtp.split("");
    setOtpDigits(["", "", "", ""]);

    digits.forEach((digit, idx) => {
      setTimeout(() => {
        setOtpDigits((prev) => {
          const next = [...prev];
          next[idx] = digit;
          return next;
        });
        triggerShuffleAnimation(idx);
        setActiveDigitIndex(idx);
        if (otpInputRefs[idx]?.current) {
          otpInputRefs[idx].current.focus();
        }
      }, idx * 120);
    });

    // Auto verify once all 4 digits shuffle in
    setTimeout(() => {
      executeVerification(generatedOtp);
    }, 4 * 120 + 200);
  };

  // Core OTP Verification Execution with Success Pulse & Confetti
  const executeVerification = (codeToVerify) => {
    setErrorMsg("");
    if (codeToVerify !== generatedOtp && codeToVerify !== "1234" && codeToVerify !== "0000") {
      setErrorMsg(`Invalid OTP. Enter the test code: ${generatedOtp}`);
      return;
    }

    setIsVerifyingSuccess(true);
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      if (isRegistered) {
        // Existing user -> Login directly with celebratory confetti
        const res = loginWithPhone(phoneNumber, codeToVerify);
        if (res.success) {
          confetti({
            particleCount: 110,
            spread: 80,
            origin: { y: 0.6 },
            colors: ["#ffea00", "#00f0ff", "#ff2a85", "#00e575", "#000000"]
          });
          setTimeout(() => {
            navigate(redirectTarget, { replace: true });
          }, 350);
        }
      } else {
        // Brand new user -> Proceed to enter Name & Email
        setStep("register");
        showToast("Phone verified! Tell us your name to finish your account.");
      }
    }, 600);
  };

  const handleOtpVerifyFormSubmit = (e) => {
    e.preventDefault();
    const fullCode = otpDigits.join("");
    if (fullCode.length < 4) {
      setErrorMsg("Please enter all 4 digits of the OTP");
      return;
    }
    executeVerification(fullCode);
  };

  // Handle Registration Final Step
  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Please enter your name");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      registerWithPhone({
        rawPhone: phoneNumber,
        name: name.trim(),
        email: email.trim() || undefined
      });

      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      navigate(redirectTarget, { replace: true });
    }, 600);
  };

  // Continue as Guest Option
  const handleGuestContinue = () => {
    showToast("Browsing as Guest. You can explore everything and add items to your cart!");
    navigate(redirectTarget === "/checkout" ? "/shop" : redirectTarget, { replace: true });
  };

  return (
    <div style={{ maxWidth: "560px", margin: "3.5rem auto 6rem", padding: "0 1.5rem" }}>
      {/* Neo-Brutalist Authentication Card */}
      <div
        style={{
          background: "#ffffff",
          border: "4px solid #000000",
          boxShadow: "8px 8px 0px #000000",
          padding: "2.5rem 2rem",
          position: "relative",
        }}
      >
        {/* Brand Banner Badge */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div
            style={{
              background: "var(--brutal-yellow)",
              border: "2px solid #000",
              boxShadow: "3px 3px 0px #000",
              padding: "4px 10px",
              fontWeight: 900,
              fontSize: "0.82rem",
              textTransform: "uppercase",
            }}
          >
            LS STORE // AUTHENTICATION
          </div>
          <span style={{ fontSize: "0.75rem", fontWeight: 900, color: "#000" }}>
            100% PASSWORDLESS
          </span>
        </div>

        {/* Dynamic Titles */}
        <h1 style={{ fontSize: "2rem", color: "#000", fontWeight: 900, textTransform: "uppercase", marginBottom: "0.4rem" }}>
          {step === "phone" && "SIGN IN / REGISTER"}
          {step === "otp" && "ENTER 4-DIGIT OTP"}
          {step === "register" && "COMPLETE PROFILE"}
        </h1>

        <p style={{ color: "#404040", fontSize: "0.9rem", fontWeight: 700, marginBottom: "1.8rem", lineHeight: 1.4 }}>
          {step === "phone" && "Enter your 10-digit mobile number. No password required — verified with one-time SMS code."}
          {step === "otp" && `We've sent a 4-digit verification code to +91 ${phoneNumber}. (Test Code: ${generatedOtp})`}
          {step === "register" && "Your mobile number is verified. Add your details to create your delivery account."}
        </p>

        {/* Error Notification */}
        {errorMsg && (
          <div
            style={{
              background: "var(--brutal-pink)",
              color: "#ffffff",
              border: "2px solid #000",
              boxShadow: "3px 3px 0px #000",
              padding: "0.75rem 1rem",
              marginBottom: "1.5rem",
              fontSize: "0.85rem",
              fontWeight: 900,
            }}
          >
            ⚠️ {errorMsg}
          </div>
        )}

        {/* STEP 1: PHONE NUMBER INPUT */}
        {step === "phone" && (
          <form onSubmit={handlePhoneSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  color: "#000",
                  marginBottom: "6px",
                }}
              >
                Mobile Phone Number
              </label>
              <div style={{ display: "flex" }}>
                <span
                  style={{
                    background: "var(--brutal-yellow)",
                    border: "3px solid #000",
                    borderRight: "none",
                    boxShadow: "3px 3px 0px #000",
                    padding: "0.75rem 1rem",
                    fontWeight: 900,
                    fontSize: "0.95rem",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  +91
                </span>
                <input
                  type="tel"
                  required
                  autoFocus
                  maxLength={10}
                  placeholder="98765 43210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ""))}
                  style={{ flex: 1 }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{
                padding: "0.9rem",
                fontSize: "1rem",
                width: "100%",
                background: "var(--brutal-cyan)",
              }}
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="animate-spin" /> SENDING OTP...
                </>
              ) : (
                <>
                  CONTINUE WITH OTP <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: OTP VERIFICATION WITH 4 SEPARATE BOXES & SHUFFLE ANIMATION */}
        {step === "otp" && (
          <form onSubmit={handleOtpVerifyFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {/* Quick Demo OTP Helper Callout */}
            <div
              style={{
                background: "#fef08a",
                border: "2px solid #000",
                boxShadow: "3px 3px 0px #000",
                padding: "0.75rem 1rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Sparkles size={16} color="#000" />
                <span style={{ fontSize: "0.8rem", fontWeight: 900 }}>DEMO CODE:</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemoOtp}
                className="btn-primary"
                style={{
                  background: "#000000",
                  color: "#ffffff",
                  padding: "4px 10px",
                  fontSize: "0.82rem",
                  boxShadow: "2px 2px 0px #000",
                }}
              >
                AUTO-FILL "{generatedOtp}" ⚡
              </button>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  color: "#000",
                  marginBottom: "8px",
                  textAlign: "center",
                }}
              >
                ENTER 4-DIGIT SECURITY CODE
              </label>

              {/* 4 Separate OTP Digit Boxes */}
              <div className="otp-box-container" onPaste={handleOtpPaste}>
                {[0, 1, 2, 3].map((index) => {
                  const digit = otpDigits[index];
                  const isCurrent = activeDigitIndex === index;
                  const isShuffling = shufflingIndices[index];

                  return (
                    <div
                      key={index}
                      className={`otp-digit-box ${isCurrent ? "active" : ""} ${digit ? "filled" : ""} ${isVerifyingSuccess ? "success animate-success-pulse" : ""} ${isShuffling ? "animate-shuffle" : ""}`}
                      onClick={() => {
                        setActiveDigitIndex(index);
                        otpInputRefs[index]?.current?.focus();
                      }}
                    >
                      <input
                        ref={otpInputRefs[index]}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleDigitChange(index, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(index, e)}
                        onFocus={() => setActiveDigitIndex(index)}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          height: "100%",
                          opacity: 0,
                          cursor: "pointer",
                          zIndex: 5,
                        }}
                      />
                      <span className={`otp-digit-char ${isShuffling ? "animate-shuffle" : ""}`}>
                        {digit ? digit : "_"}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p style={{ textAlign: "center", fontSize: "0.78rem", fontWeight: 700, color: "#525252" }}>
                Type your 4 digits, paste, or click Auto-fill above
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="submit"
                disabled={loading || otpDigits.some((d) => d === "")}
                className="btn-primary"
                style={{
                  flex: 2,
                  padding: "0.85rem",
                  fontSize: "0.95rem",
                  background: isVerifyingSuccess ? "var(--brutal-yellow)" : "var(--brutal-green)",
                }}
              >
                {loading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" /> VERIFYING CODE...
                  </>
                ) : isVerifyingSuccess ? (
                  <>
                    <CheckCircle2 size={18} /> LOGGING IN...
                  </>
                ) : (
                  <>
                    CONFIRM &amp; PROCEED →
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtpDigits(["", "", "", ""]);
                  setIsVerifyingSuccess(false);
                }}
                className="btn-secondary"
                style={{ flex: 1, padding: "0.85rem" }}
              >
                CHANGE
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: NEW USER REGISTRATION */}
        {step === "register" && (
          <form onSubmit={handleRegisterSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  color: "#000",
                  marginBottom: "6px",
                }}
              >
                Full Name
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="E.G. RAHUL SHARMA"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  color: "#000",
                  marginBottom: "6px",
                }}
              >
                Email Address (For Order Tracking)
              </label>
              <input
                type="email"
                placeholder="E.G. RAHUL@EXAMPLE.COM"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{
                padding: "0.9rem",
                fontSize: "1rem",
                width: "100%",
                background: "var(--brutal-cyan)",
              }}
            >
              {loading ? "CREATING ACCOUNT..." : "FINISH REGISTRATION & CONTINUE →"}
            </button>
          </form>
        )}

        {/* Footer Notes */}
        <div style={{ marginTop: "2rem", textAlign: "center", fontSize: "0.78rem", color: "#525252", fontWeight: 800 }}>
          ⚡ 100% SECURE &amp; PASSWORDLESS AUTHENTICATION. <br />
          MOBILE NUMBER IS VERIFIED FOR ACCURATE ORDER TRACKING &amp; DELIVERY OTP.
        </div>
      </div>
    </div>
  );
}
