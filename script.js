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

/* Contact form: open a pre-filled email */
(() => {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;
  const status = form.querySelector(".form__status");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const body = `Name: ${name}\nContact: ${data.get("contact")}\n\n${data.get("message")}`;
    const subject = `New project enquiry from ${name}`;
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent =
      "Thank you! Your email app should open with your message ready to send.";
  });
})();
