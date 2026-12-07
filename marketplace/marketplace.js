(() => {
  const S = window.FlomaiStore;
  if (!S) return;

  const params = new URLSearchParams(window.location.search);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const syncCartBadge = () => {
    $$("[data-cart-count]").forEach((el) => {
      el.textContent = String(S.cartCount());
    });
  };

  const categoryName = (id) =>
    S.categories.find((c) => c.id === id)?.name || id;

  const renderNav = () => {
    const nav = $("[data-category-nav]");
    if (!nav) return;
    const current = params.get("cat") || "all";
    nav.innerHTML = S.categories
      .map(
        (c) =>
          `<a href="index.html?cat=${c.id}" class="${current === c.id ? "is-active" : ""}">${c.name}</a>`
      )
      .join("");
  };

  const renderFilters = () => {
    const box = $("[data-filter-categories]");
    if (!box) return;
    const current = params.get("cat") || "all";
    box.innerHTML = S.categories
      .map(
        (c) => `<label>
          <input type="radio" name="cat" value="${c.id}" ${current === c.id ? "checked" : ""} data-cat-radio />
          ${c.name}
        </label>`
      )
      .join("");
  };

  const getFilters = () => ({
    q: ($("[data-search-input]")?.value || params.get("q") || "").trim().toLowerCase(),
    cat: params.get("cat") || "all",
    min: Number($("[data-price-min]")?.value || params.get("min") || 0),
    max: Number($("[data-price-max]")?.value || params.get("max") || 0),
    free: $("[data-shipping-free]")?.checked || params.get("free") === "1",
    stock: $("[data-in-stock]") ? $("[data-in-stock]").checked : true,
    sort: $("[data-sort]")?.value || "relevance",
  });

  const filterProducts = () => {
    const f = getFilters();
    let list = S.getProducts();

    if (f.q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(f.q) ||
          p.description.toLowerCase().includes(f.q) ||
          p.sku.toLowerCase().includes(f.q)
      );
    }
    if (f.cat && f.cat !== "all") list = list.filter((p) => p.category === f.cat);
    if (f.min) list = list.filter((p) => p.price >= f.min);
    if (f.max) list = list.filter((p) => p.price <= f.max);
    if (f.free) list = list.filter((p) => p.shippingFree);
    if (f.stock) list = list.filter((p) => p.stock > 0);

    switch (f.sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "sales":
        list.sort((a, b) => b.sales - a.sales);
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.sales - a.sales);
    }
    return list;
  };

  const cardHTML = (p) => `
    <a class="ml-card" href="producto.html?id=${encodeURIComponent(p.id)}">
      <div class="ml-card-media"><img src="${p.image}" alt="${p.title}" /></div>
      <div class="ml-card-body">
        ${p.shippingFree ? '<span class="ml-badge">FULL</span>' : ""}
        <h3 class="ml-card-title">${p.title}</h3>
        ${p.compareAt && p.compareAt > p.price ? `<span class="ml-price-old">${S.formatCLP(p.compareAt)}</span>` : ""}
        <p class="ml-price">${S.formatCLP(p.price)}</p>
        <p class="ml-installments">${S.installmentText(p.price)}</p>
        ${p.shippingFree ? '<p class="ml-shipping">Envío gratis</p>' : '<p class="ml-meta">Envío a acordar</p>'}
        <p class="ml-meta">${p.sales}+ vendidos · ${p.rating} ★ (${p.reviews})</p>
      </div>
    </a>`;

  const renderResults = () => {
    const grid = $("[data-results]");
    const empty = $("[data-empty]");
    const count = $("[data-results-count]");
    if (!grid) return;
    const list = filterProducts();
    if (count) count.textContent = `${list.length} resultado${list.length === 1 ? "" : "s"}`;
    grid.innerHTML = list.map(cardHTML).join("");
    if (empty) empty.hidden = list.length > 0;
  };

  const initListing = () => {
    if (!$("[data-results]")) return;
    const input = $("[data-search-input]");
    if (input && params.get("q")) input.value = params.get("q");
    if ($("[data-price-min]") && params.get("min")) $("[data-price-min]").value = params.get("min");
    if ($("[data-price-max]") && params.get("max")) $("[data-price-max]").value = params.get("max");
    if ($("[data-shipping-free]") && params.get("free") === "1") $("[data-shipping-free]").checked = true;

    renderNav();
    renderFilters();
    renderResults();

    $("[data-search-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = $("[data-search-input]")?.value || "";
      const url = new URL(window.location.href);
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      window.location.href = url.toString();
    });

    $$("[data-cat-radio]").forEach((el) => {
      el.addEventListener("change", () => {
        const url = new URL(window.location.href);
        url.searchParams.set("cat", el.value);
        window.location.href = url.toString();
      });
    });

    $("[data-price-apply]")?.addEventListener("click", () => {
      const url = new URL(window.location.href);
      const min = $("[data-price-min]")?.value;
      const max = $("[data-price-max]")?.value;
      if (min) url.searchParams.set("min", min); else url.searchParams.delete("min");
      if (max) url.searchParams.set("max", max); else url.searchParams.delete("max");
      window.location.href = url.toString();
    });

    $("[data-shipping-free]")?.addEventListener("change", (e) => {
      const url = new URL(window.location.href);
      if (e.target.checked) url.searchParams.set("free", "1");
      else url.searchParams.delete("free");
      window.location.href = url.toString();
    });

    $("[data-in-stock]")?.addEventListener("change", renderResults);
    $("[data-sort]")?.addEventListener("change", renderResults);
    $("[data-toggle-filters]")?.addEventListener("click", () => {
      $("[data-filters]")?.classList.toggle("is-open");
    });
  };

  const initProduct = () => {
    const root = $("[data-product-detail]");
    if (!root) return;
    const id = params.get("id");
    const p = S.getProduct(id);
    if (!p || p.active === false) {
      root.innerHTML = `<div class="ml-empty" style="grid-column:1/-1">Esta publicación no está disponible. <a href="index.html">Volver</a></div>`;
      return;
    }

    document.title = `${p.title} | Flomai Market`;
    const crumb = $("[data-breadcrumb]");
    if (crumb) {
      crumb.innerHTML = `<a href="index.html">Marketplace</a> › <a href="index.html?cat=${p.category}">${categoryName(p.category)}</a> › ${p.title}`;
    }

    const images = p.images?.length ? p.images : [p.image];
    root.innerHTML = `
      <div class="ml-detail-main">
        <div class="ml-gallery">
          <div class="ml-thumbs">
            ${images.map((src, i) => `<button type="button" class="${i === 0 ? "is-active" : ""}" data-thumb="${src}"><img src="${src}" alt="" /></button>`).join("")}
          </div>
          <div class="ml-main-image"><img src="${images[0]}" alt="${p.title}" data-main-image /></div>
        </div>
        <h2 style="font-weight:500;margin:0 0 8px">Descripción</h2>
        <p style="color:#666;margin:0">${p.description}</p>
        <p style="color:#999;font-size:13px;margin-top:12px">SKU ${p.sku} · Stock ${p.stock} unidades</p>
      </div>
      <aside class="ml-detail-buy">
        <p class="ml-condition">${p.condition} | +${p.sales} vendidos</p>
        <h1 class="ml-detail-title">${p.title}</h1>
        ${p.compareAt && p.compareAt > p.price ? `<span class="ml-price-old">${S.formatCLP(p.compareAt)}</span>` : ""}
        <p class="ml-detail-price">${S.formatCLP(p.price)}</p>
        <p class="ml-installments">${S.installmentText(p.price)}</p>
        ${p.shippingFree ? '<p class="ml-shipping">Llega gratis</p>' : '<p class="ml-meta">Costo de envío a calcular</p>'}
        <div class="ml-qty">
          <label for="qty">Cantidad</label>
          <input id="qty" type="number" min="1" max="${p.stock}" value="1" data-qty />
          <span style="color:#999;font-size:13px">(${p.stock} disponibles)</span>
        </div>
        <button class="btn-buy" type="button" data-buy>Comprar ahora</button>
        <button class="btn-cart" type="button" data-add>Agregar al carrito</button>
        <div class="seller-box">
          <p><strong>Vendido por Flomai</strong></p>
          <p>Distribuye y vende · Quinta Región · Desde 2021</p>
          <p>★ ${p.rating} · ${p.reviews} opiniones</p>
        </div>
      </aside>`;

    $$("[data-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-thumb]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        $("[data-main-image]").src = btn.dataset.thumb;
      });
    });

    const add = (goCheckout) => {
      const qty = Number($("[data-qty]")?.value || 1);
      S.addToCart(p.id, qty);
      syncCartBadge();
      if (goCheckout) window.location.href = "carrito.html";
      else {
        const btn = $("[data-add]");
        if (btn) {
          btn.textContent = "Agregado ✓";
          setTimeout(() => (btn.textContent = "Agregar al carrito"), 1200);
        }
      }
    };

    $("[data-add]")?.addEventListener("click", () => add(false));
    $("[data-buy]")?.addEventListener("click", () => add(true));
  };

  const setPayStatus = (msg, isError = false) => {
    const el = $("[data-pay-status]");
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || "";
    el.classList.toggle("is-error", Boolean(isError));
  };

  const buildCheckoutPayload = (order, buyer) => ({
    orderId: order.id,
    buyer,
    items: order.items.map((i) => ({
      id: i.id,
      title: i.title,
      qty: i.qty,
      price: i.price,
    })),
    total: order.total,
  });

  const startOnlinePayment = async (provider, order, buyer, submitBtn) => {
    const endpoint =
      provider === "paypal"
        ? "../api/create-paypal.php"
        : "../api/create-mercadopago.php";

    setPayStatus(
      provider === "paypal"
        ? "Creando orden en PayPal…"
        : "Creando preferencia en Mercado Pago…"
    );
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Redirigiendo…";
    }

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCheckoutPayload(order, buyer)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.checkoutUrl) {
        throw new Error(data.error || "No se pudo iniciar el pago");
      }
      S.updateOrder(order.id, {
        status: "esperando_pago",
        paymentMethod: provider,
        providerRef: data.preferenceId || data.paypalOrderId || null,
      });
      window.location.href = data.checkoutUrl;
    } catch (err) {
      setPayStatus(
        `${err.message}. Revisa api/config.php con tus credenciales, o elige “Pedido sin pago online”.`,
        true
      );
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Ir a pagar";
      }
    }
  };

  const initCart = () => {
    const list = $("[data-cart-list]");
    if (!list) return;

    const syncPayButton = () => {
      const method = $('input[name="payment"]:checked')?.value || "mercadopago";
      const btn = $("[data-pay-submit]");
      if (!btn) return;
      if (method === "manual") btn.textContent = "Confirmar pedido";
      else if (method === "paypal") btn.textContent = "Pagar con PayPal";
      else btn.textContent = "Pagar con Mercado Pago";
    };

    const paint = () => {
      const items = S.cartDetails();
      syncCartBadge();
      $("[data-summary-count]").textContent = String(S.cartCount());
      $("[data-summary-total]").textContent = S.formatCLP(S.cartTotal());
      syncPayButton();

      const form = $("[data-checkout-form]");
      if (form) form.style.display = items.length ? "" : "none";

      if (!items.length) {
        list.innerHTML = `<div class="ml-empty">Tu carrito está vacío. <a href="index.html">Ir al marketplace</a></div>`;
        return;
      }

      list.innerHTML = items
        .map(
          (i) => `<div class="ml-cart-row">
            <img src="${i.product.image}" alt="" />
            <div>
              <a href="producto.html?id=${i.id}"><strong>${i.product.title}</strong></a>
              <p style="margin:6px 0;color:#666">${S.formatCLP(i.product.price)}</p>
              <button type="button" data-remove="${i.id}" style="border:0;background:none;color:#1f4a45;cursor:pointer;padding:0">Eliminar</button>
            </div>
            <input type="number" min="1" max="${i.product.stock}" value="${i.qty}" data-qty-id="${i.id}" style="width:70px;padding:8px;border:1px solid #e6e6e6;border-radius:6px" />
            <strong>${S.formatCLP(i.lineTotal)}</strong>
          </div>`
        )
        .join("");

      $$("[data-remove]").forEach((btn) =>
        btn.addEventListener("click", () => {
          S.setCartQty(btn.dataset.remove, 0);
          paint();
        })
      );
      $$("[data-qty-id]").forEach((input) =>
        input.addEventListener("change", () => {
          S.setCartQty(input.dataset.qtyId, Number(input.value));
          paint();
        })
      );
    };

    paint();
    $$('input[name="payment"]').forEach((el) =>
      el.addEventListener("change", syncPayButton)
    );

    $("[data-checkout-form]")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!S.cartCount()) {
        setPayStatus("Agrega productos antes de pagar.", true);
        return;
      }

      const fd = new FormData(e.target);
      const buyer = {
        nombre: fd.get("nombre"),
        empresa: fd.get("empresa"),
        email: fd.get("email"),
        telefono: fd.get("telefono"),
        direccion: fd.get("direccion"),
      };
      const method = String(fd.get("payment") || "mercadopago");
      const submitBtn = $("[data-pay-submit]");
      const ok = $("[data-order-ok]");
      if (ok) ok.hidden = true;

      if (method === "manual") {
        const order = S.placeOrder(buyer, {
          status: "nuevo",
          paymentMethod: "manual",
          clearCart: true,
          deductStock: true,
        });
        if (!order) return;
        paint();
        if (ok) {
          ok.hidden = false;
          ok.textContent = `Pedido ${order.id} recibido. Total ${S.formatCLP(order.total)}. Te contactaremos para coordinar.`;
        }
        e.target.reset();
        syncPayButton();
        return;
      }

      // Online: crea orden pendiente sin vaciar carrito ni descontar stock aún
      const order = S.placeOrder(buyer, {
        status: "esperando_pago",
        paymentMethod: method,
        clearCart: false,
        deductStock: false,
      });
      if (!order) return;
      await startOnlinePayment(method, order, buyer, submitBtn);
    });
  };

  syncCartBadge();
  initListing();
  initProduct();
  initCart();
})();
