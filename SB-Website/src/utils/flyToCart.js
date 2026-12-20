// src/utils/flyToCart.js

/**
 * Animates a product thumbnail flying in a smooth parabolic arc
 * from the source element to the navbar cart icon, then bumps the cart.
 */
export function flyToCart(sourceEl, imageUrl, options = {}) {
  if (typeof window === "undefined" || !sourceEl) return;

  const cartEl =
    document.querySelector('[data-cart-target="true"]') ||
    document.querySelector('a[href="/cart"]');

  if (!cartEl) return;

  const triggerCartBump = () => {
    cartEl.classList.remove("cart-bump");
    // Force reflow so rapid consecutive adds replay the animation cleanly
    void cartEl.offsetWidth;
    cartEl.classList.add("cart-bump");
    window.setTimeout(() => {
      cartEl.classList.remove("cart-bump");
    }, 520);
  };

  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    triggerCartBump();
    return;
  }

  const startRect = sourceEl.getBoundingClientRect();
  const endRect = cartEl.getBoundingClientRect();

  if (endRect.width === 0 && endRect.height === 0) {
    triggerCartBump();
    return;
  }

  const size = Math.min(Math.max(Math.min(startRect.width, startRect.height) * 0.55, 56), 96);
  const startX = startRect.left + startRect.width / 2 - size / 2;
  const startY = startRect.top + startRect.height / 2 - size / 2;
  const endX = endRect.left + endRect.width / 2 - size / 2;
  const endY = endRect.top + endRect.height / 2 - size / 2;

  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const arcLift = Math.max(80, Math.min(180, Math.abs(deltaX) * 0.25));
  const midX = deltaX * 0.45;
  const midY = Math.min(0, deltaY) - arcLift;

  const flyer = document.createElement("div");
  flyer.className = "fly-to-cart-item";
  flyer.style.width = `${size}px`;
  flyer.style.height = `${size}px`;
  flyer.style.left = `${startX}px`;
  flyer.style.top = `${startY}px`;

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "";
    img.draggable = false;
    flyer.appendChild(img);
  } else {
    flyer.classList.add("fly-to-cart-fallback");
  }

  document.body.appendChild(flyer);

  const duration = options.duration || 680;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    flyer.remove();
    triggerCartBump();
  };

  if (typeof flyer.animate === "function") {
    const animation = flyer.animate(
      [
        {
          transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)",
          opacity: 1,
          offset: 0,
        },
        {
          transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.72) rotate(-8deg)`,
          opacity: 0.95,
          offset: 0.42,
        },
        {
          transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.2) rotate(12deg)`,
          opacity: 0.35,
          offset: 1,
        },
      ],
      {
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      }
    );
    animation.onfinish = cleanup;
    animation.oncancel = cleanup;
  } else {
    flyer.style.transition = `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${duration}ms ease`;
    requestAnimationFrame(() => {
      flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.2)`;
      flyer.style.opacity = "0.2";
    });
  }

  window.setTimeout(cleanup, duration + 120);
}
