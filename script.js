(() => {
  const header = document.querySelector("[data-header]");
  const nav = document.querySelector("[data-nav]");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const progress = document.querySelector(".scroll-progress span");
  const ruta = document.querySelector(".ruta-invisible");
  const panel = document.querySelector("[data-compas-panel]");
  const panelKicker = document.querySelector("[data-panel-kicker]");
  const panelTitle = document.querySelector("[data-panel-title]");
  const panelCopy = document.querySelector("[data-panel-copy]");
  const form = document.querySelector("[data-contact-form]");
  const formNote = document.querySelector("[data-form-note]");

  const content = {
    importa: {
      kicker: "Operación",
      title: "Importa",
      copy: "Traemos desde el exterior lo que el mercado chileno pide con criterio: fragancias árabes y líneas de cuidado con estándar comercial.",
    },
    distribuye: {
      kicker: "Operación",
      title: "Distribuye",
      copy: "Desde la Quinta Región acercamos disponibilidad a retail, mayoristas e instituciones. Menos fricción. Más continuidad de stock.",
    },
    exporta: {
      kicker: "Operación",
      title: "Exporta",
      copy: "Proyectamos productos y relaciones comerciales hacia nuevos destinos, con la misma disciplina con la que abastecemos Chile.",
    },
    perfumes: {
      kicker: "Línea Flomai",
      title: "Perfumes árabes",
      copy: "Fragancias de carácter oriental para quienes buscan presencia, profundidad y una propuesta distinta en góndola.",
    },
    hogar: {
      kicker: "Línea Flomai",
      title: "Hogar",
      copy: "Productos pensados para el ritmo real de las casas y los negocios: útiles, consistentes y listos para rotar.",
    },
    limpieza: {
      kicker: "Línea Flomai",
      title: "Limpieza",
      copy: "Soluciones de limpieza para entornos que no pueden improvisar: hogares, comercios y operaciones que exigen higiene confiable.",
    },
    higiene: {
      kicker: "Línea Flomai",
      title: "Higiene",
      copy: "Papel higiénico y toallas adsorbentes con foco en reposición estable. Lo esencial, bien abastecido.",
    },
    cuidado: {
      kicker: "Línea Flomai",
      title: "Cuidado adulto",
      copy: "Pañales de adultos y apósitos con una mirada comercial seria: dignidad, continuidad y servicio para quienes realmente los necesitan.",
    },
    desinfeccion: {
      kicker: "Línea Flomai",
      title: "Desinfección",
      copy: "Toallas desinfectantes para mantener espacios seguros sin complicar la operación de compra ni la logística.",
    },
  };

  const setPanel = (key) => {
    const item = content[key];
    if (!item || !panel) return;

    panel.classList.add("is-live");
    panelKicker.textContent = item.kicker;
    panelTitle.textContent = item.title;
    panelCopy.textContent = item.copy;

    document.querySelectorAll(".compas-node, .compas-orbit").forEach((el) => {
      el.classList.toggle(
        "is-active",
        el.dataset.node === key || el.dataset.orbit === key
      );
    });
  };

  document.querySelectorAll("[data-node], [data-orbit]").forEach((el) => {
    el.addEventListener("click", () => {
      setPanel(el.dataset.node || el.dataset.orbit);
    });

    el.addEventListener("mouseenter", () => {
      if (window.matchMedia("(hover: hover)").matches) {
        setPanel(el.dataset.node || el.dataset.orbit);
      }
    });
  });

  // Arranque distintivo del Compás
  setTimeout(() => setPanel("distribuye"), 700);

  const onScroll = () => {
    const scrolled = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? scrolled / max : 0;

    if (header) header.classList.toggle("is-scrolled", scrolled > 24);
    if (progress) progress.style.width = `${ratio * 100}%`;
    if (ruta) ruta.style.opacity = String(0.2 + ratio * 0.45);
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

  const revealTargets = document.querySelectorAll(
    ".section-intro, .historia-copy, .historia-visual, .linea, .promesa-inner, .contacto-panel, .compas-stage"
  );

  revealTargets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  revealTargets.forEach((el) => observer.observe(el));

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const nombre = data.get("nombre");
      const empresa = data.get("empresa");
      const interes = data.get("interes");
      const mensaje = data.get("mensaje");

      const subject = encodeURIComponent(`Consulta Flomai — ${interes}`);
      const body = encodeURIComponent(
        `Nombre: ${nombre}\nEmpresa: ${empresa || "—"}\nInterés: ${interes}\n\n${mensaje}`
      );

      if (formNote) formNote.hidden = false;
      window.location.href = `mailto:contacto@flomai.cl?subject=${subject}&body=${body}`;
    });
  }
})();
