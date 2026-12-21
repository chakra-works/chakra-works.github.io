/* Shared page loader */
(() => {
  let loader = document.querySelector(".page-loader");
  if (!loader) return;
  document.body.classList.add("is-loading");

  let start = performance.now();
  let hidden = false;
  const minimumDisplay = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 600
    : 2000;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => loader.classList.add("is-playing"));
  });

  const hideLoader = () => {
    if (hidden) return;
    hidden = true;
    const elapsed = performance.now() - start;
    const remaining = Math.max(0, minimumDisplay - elapsed);
    setTimeout(() => {
      loader.classList.add("is-hidden");
      setTimeout(() => {
        document.body.classList.remove("is-loading");
        loader.remove();
      }, 400);
    }, remaining);
  };

  if (document.readyState === "complete") {
    hideLoader();
  } else {
    addEventListener("load", hideLoader, { once: true });
  }

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target ||
        link.hasAttribute("download")
      ) {
        return;
      }

      const destination = new URL(link.href, location.href);
      if (
        destination.origin !== location.origin ||
        (destination.pathname === location.pathname &&
          destination.hash)
      ) {
        return;
      }

      event.preventDefault();
      if (!loader.isConnected) {
        loader = document.createElement("div");
        loader.className = "page-loader";
        loader.setAttribute("role", "status");
        loader.setAttribute("aria-label", "Loading");
        loader.setAttribute("aria-live", "polite");
        loader.innerHTML =
          '<span class="page-loader__mark" aria-hidden="true"></span>';
        document.body.prepend(loader);
      }
      loader.classList.remove("is-hidden");
      loader.classList.remove("is-playing");
      document.body.classList.add("is-loading");
      start = performance.now();
      hidden = false;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          location.href = destination.href;
        });
      });
    });
  });

  addEventListener("pageshow", (event) => {
    if (event.persisted) {
      loader.classList.add("is-hidden");
      document.body.classList.remove("is-loading");
      hidden = true;
    }
  });
})();

/* Scroll reveal */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-visible");
        obs.unobserve(e.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    el.classList.add("reveal");
    io.observe(el);
  });
})();

/* Touch devices: highlight the card in the middle of the screen */
(() => {
  if (
    !matchMedia("(hover: none)").matches ||
    !matchMedia("(max-width: 640px)").matches
  )
    return;

  const cards = [...document.querySelectorAll(".card")];
  if (!cards.length) return;

  let frame = 0;
  let hasScrolled = false;
  const updateProminentCard = () => {
    frame = 0;
    if (scrollY > 0) hasScrolled = true;

    if (!hasScrolled) {
      cards.forEach((card) => card.classList.remove("is-active"));
      return;
    }

    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const viewportCenterX = viewportWidth / 2;
    const viewportCenterY = viewportHeight / 2;
    let prominent = null;
    let prominentScore = -1;

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const visibleWidth = Math.max(
        0,
        Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0),
      );
      const visibleHeight = Math.max(
        0,
        Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0),
      );
      const visibleArea = visibleWidth * visibleHeight;
      if (!visibleArea) return;

      const cardArea = rect.width * rect.height;
      const visibility = cardArea ? visibleArea / cardArea : 0;
      const cardCenterX = rect.left + rect.width / 2;
      const cardCenterY = rect.top + rect.height / 2;
      const isInFocus =
        visibility >= 0.45 &&
        cardCenterY >= viewportHeight * 0.25 &&
        cardCenterY <= viewportHeight * 0.75;
      if (!isInFocus) return;

      const distance = Math.hypot(
        cardCenterX - viewportCenterX,
        cardCenterY - viewportCenterY,
      );
      const score = visibility * 2 - distance / Math.max(viewportHeight, 1);

      if (score > prominentScore) {
        prominentScore = score;
        prominent = card;
      }
    });

    cards.forEach((card) =>
      card.classList.toggle("is-active", card === prominent),
    );
  };
  const scheduleUpdate = () => {
    if (frame) return;
    frame = requestAnimationFrame(updateProminentCard);
  };

  addEventListener("scroll", scheduleUpdate, { passive: true });
  addEventListener("resize", scheduleUpdate);
  scheduleUpdate();
})();

/* Contact form: submit to Formspree and show in-page feedback */
(() => {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;
  const status = form.querySelector(".form__status");
  const button = form.querySelector("button[type='submit']");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    button.disabled = true;
    status.textContent = "Sending...";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const responseText = await response.text();
      let result;
      try {
        result = responseText ? JSON.parse(responseText) : null;
      } catch {
        result = responseText;
      }

      if (!response.ok) {
        const message =
          result && typeof result === "object"
            ? result.error ||
              (Array.isArray(result.errors)
                ? result.errors.map((item) => item.message).join(", ")
                : null)
            : result;
        throw new Error(
          `Formspree returned HTTP ${response.status}${message ? `: ${message}` : ""}`,
        );
      }

      if (
        !result ||
        typeof result !== "object" ||
        result.ok !== true
      ) {
        const message =
          result && typeof result === "object"
            ? result.error ||
              (Array.isArray(result.errors)
                ? result.errors.map((item) => item.message).join(", ")
                : null)
            : result;
        throw new Error(
          `Formspree rejected the submission${message ? `: ${message}` : "."}`,
        );
      }
      form.reset();
      status.textContent =
        "Message sent successfully. Thanks for reaching out — I'll contact you soon.";
    } catch (error) {
      if (error.name === "AbortError") {
        console.error("Formspree request timed out.", error);
      } else if (error instanceof TypeError) {
        console.error("Formspree network error.", error);
      } else {
        console.error("Formspree submission failed.", error);
      }
      status.textContent =
        "Sorry, your message could not be sent. Please try again or email chkrabortysubho678@gmail.com.";
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
    }
  });
})();

/* Keep the Contact + Footer viewport anchored directly below the navbar */
(() => {
  const target = document.querySelector("#contact");
  const nav = document.querySelector(".nav");
  if (!target || !nav) return;

  const scrollToContact = () => {
    const navHeight = nav.getBoundingClientRect().height;
    const top = target.getBoundingClientRect().top + scrollY - navHeight;
    scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  document.querySelectorAll('a[href="#contact"], a[href="about.html#contact"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (location.pathname.endsWith("about.html") || location.pathname === "/") {
        event.preventDefault();
        history.replaceState(null, "", "#contact");
        scrollToContact();
      }
    });
  });

  if (location.hash === "#contact") {
    requestAnimationFrame(() => requestAnimationFrame(scrollToContact));
  }
})();
