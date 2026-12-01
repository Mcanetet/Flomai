(() => {
  const header = document.querySelector("[data-header]");
  const nav = document.querySelector("[data-nav]");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const filters = document.querySelectorAll("[data-filter]");
  const products = document.querySelectorAll("[data-category]");
  const empty = document.querySelector("[data-catalog-empty]");
  const interestSelect = document.querySelector("[data-interest-select]");
  const form = document.querySelector("[data-contact-form]");
  const formNote = document.querySelector("[data-form-note]");

  const onScroll = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 10);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => nav.classList.remove("is-open"));
    });
  }

  const applyFilter = (value) => {
    let visible = 0;

    products.forEach((product) => {
      const show = value === "all" || product.dataset.category === value;
      product.classList.toggle("is-hidden", !show);
      if (show) visible += 1;
    });

    if (empty) empty.hidden = visible > 0;

    filters.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === value);
    });
  };

  filters.forEach((btn) => {
    btn.addEventListener("click", () => applyFilter(btn.dataset.filter));
  });

  document.querySelectorAll("[data-interest]").forEach((link) => {
    link.addEventListener("click", () => {
      if (interestSelect) {
        interestSelect.value = link.dataset.interest;
      }
    });
  });

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const subject = encodeURIComponent(`Cotización B2B Flomai — ${data.get("interes")}`);
      const body = encodeURIComponent(
        `Nombre: ${data.get("nombre")}\nEmpresa: ${data.get("empresa")}\nInterés: ${data.get("interes")}\nVolumen: ${data.get("volumen") || "—"}\n\n${data.get("mensaje")}`
      );

      if (formNote) formNote.hidden = false;
      window.location.href = `mailto:contacto@flomai.cl?subject=${subject}&body=${body}`;
    });
  }
})();
