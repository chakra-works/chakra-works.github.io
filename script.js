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
    !("IntersectionObserver" in window)
  )
    return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) =>
        e.target.classList.toggle("is-active", e.isIntersecting),
      );
    },
    { rootMargin: "-40% 0px -40% 0px" },
  );
  document.querySelectorAll(".card").forEach((card) => io.observe(card));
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
