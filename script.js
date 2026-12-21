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

/* Contact form: submit to FormSubmit and show in-page feedback */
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
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(
        `https://formsubmit.co/ajax/${form.dataset.email}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
          signal: controller.signal,
        },
      );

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
            ? result.message || result.error
            : result;
        throw new Error(
          `FormSubmit returned HTTP ${response.status}${message ? `: ${message}` : ""}`,
        );
      }

      const success =
        result &&
        typeof result === "object" &&
        (result.success === true ||
          result.success === "true" ||
          result.success === "success");
      const plainSuccess =
        typeof result === "string" &&
        (result === "true" ||
          result === "success");

      if (!success && !plainSuccess) {
        const message =
          result && typeof result === "object"
            ? result.message || result.error
            : result;
        throw new Error(
          `FormSubmit rejected the submission${message ? `: ${message}` : "."}`,
        );
      }
      form.reset();
      status.textContent =
        "Message sent successfully. Thanks for reaching out — I'll contact you soon.";
    } catch (error) {
      if (error.name === "AbortError") {
        console.error("FormSubmit request timed out.", error);
      } else if (error instanceof TypeError) {
        console.error("FormSubmit network error.", error);
      } else {
        console.error("FormSubmit submission failed.", error);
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
