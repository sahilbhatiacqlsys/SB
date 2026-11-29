// src/utils/confetti.js
import confetti from "canvas-confetti";

/**
 * Trigger cute, elegant party popper confetti
 * Relatable, joyful without being overwhelming
 */
export function firePartyPopper() {
  // Center burst
  confetti({
    particleCount: 50,
    spread: 60,
    origin: { y: 0.65 },
    colors: ["#a78bfa", "#38bdf8", "#34d399", "#fbbf24", "#f472b6"],
    ticks: 180,
    gravity: 1.1,
    scalar: 0.9
  });

  // Dual cute side cannons
  setTimeout(() => {
    confetti({
      particleCount: 25,
      angle: 60,
      spread: 45,
      origin: { x: 0.15, y: 0.75 },
      colors: ["#c084fc", "#60a5fa", "#f43f5e"]
    });
    confetti({
      particleCount: 25,
      angle: 120,
      spread: 45,
      origin: { x: 0.85, y: 0.75 },
      colors: ["#34d399", "#a855f7", "#38bdf8"]
    });
  }, 120);
}

/**
 * Gentle sparkle celebration for smaller achievements (e.g., adding to cart, wishlisting)
 */
export function fireMiniSparkles(x = 0.5, y = 0.5) {
  confetti({
    particleCount: 20,
    spread: 40,
    origin: { x, y },
    colors: ["#a78bfa", "#fbcfe8", "#38bdf8"],
    ticks: 120,
    gravity: 0.8,
    scalar: 0.7
  });
}
