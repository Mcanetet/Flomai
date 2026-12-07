(() => {
  const S = window.FlomaiStore;
  if (!S) return;

  const page = document.body.dataset.page;
  if (page !== "login" && !S.requireAuth("index.html")) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const params = new URLSearchParams(location.search);

  const nav = (active) => `
    <aside class="sidebar">
      <div class="brand">
        <img src="../assets/logo-flomai-corte.jpg" alt="Flomai" />
        <div>
          <strong>Flomai Admin</strong>
          <span>Gestión marketplace</span>
        </div>
      </div>
      <a href="dashboard.html" class="${active === "dashboard" ? "is-active" : ""}">Dashboard</a>
      <a href="productos.html" class="${active === "productos" ? "is-active" : ""}">Productos</a>
      <a href="producto-form.html" class="${active === "nuevo" ? "is-active" : ""}">Subir producto</a>
      <a href="precios.html" class="${active === "precios" ? "is-active" : ""}">Precios y stock</a>
      <a href="pedidos.html" class="${active === "pedidos" ? "is-active" : ""}">Pedidos</a>
      <a href="../marketplace/index.html" target="_blank">Ver marketplace ↗</a>
      <div class="spacer"></div>
      <button class="logout" type="button" data-logout>Cerrar sesión</button>
    </aside>`;

  const mountShell = (active) => {
    const shell = $(".admin-shell");
    if (!shell) return;
    shell.insertAdjacentHTML("afterbegin", nav(active));
    $("[data-logout]")?.addEventListener("click", () => {
      S.logout();
      location.href = "index.html";
    });
  };

  const categoryOptions = (selected = "hogar") =>
    S.categories
      .filter((c) => c.id !== "all")
      .map((c) => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${c.name}</option>`)
      .join("");

  const initDashboard = () => {
    if (page !== "dashboard") return;
    mountShell("dashboard");
    const st = S.stats();
    $("[data-stat-products]").textContent = st.totalProducts;
    $("[data-stat-active]").textContent = st.activeProducts;
    $("[data-stat-low]").textContent = st.lowStock;
    $("[data-stat-orders]").textContent = st.orders;
    $("[data-stat-revenue]").textContent = S.formatCLP(st.revenue);
    $("[data-stat-inventory]").textContent = S.formatCLP(st.inventoryValue);

    const low = S.getProducts(true).filter((p) => p.stock <= 20);
    const box = $("[data-low-stock]");
    box.innerHTML = low.length
      ? low
          .map(
            (p) => `<tr>
              <td>${p.title}</td>
              <td>${p.sku}</td>
              <td><span class="tag tag-warn">${p.stock} u.</span></td>
              <td><a class="btn" href="producto-form.html?id=${p.id}">Editar</a></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" class="empty">Sin alertas de stock bajo.</td></tr>`;

    const orders = S.getOrders().slice(0, 5);
    $("[data-recent-orders]").innerHTML = orders.length
      ? orders
          .map(
            (o) => `<tr>
              <td>${o.id}</td>
              <td>${o.buyer?.nombre || "—"}</td>
              <td>${S.formatCLP(o.total)}</td>
              <td><span class="tag tag-ok">${o.status}</span></td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" class="empty">Aún no hay pedidos.</td></tr>`;
  };

  const initProducts = () => {
    if (page !== "productos") return;
    mountShell("productos");
    const q = $("[data-product-search]");
    const paint = () => {
      const term = (q?.value || "").toLowerCase();
      let list = S.getProducts(true);
      if (term) {
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(term) ||
            p.sku.toLowerCase().includes(term) ||
            p.category.includes(term)
        );
      }
      $("[data-products-table]").innerHTML = list
        .map(
          (p) => `<tr>
            <td><img src="${p.image}" alt="" /></td>
            <td>
              <strong>${p.title}</strong><br />
              <span style="color:#667788;font-size:.8rem">${p.sku}</span>
            </td>
            <td>${S.categories.find((c) => c.id === p.category)?.name || p.category}</td>
            <td>${S.formatCLP(p.price)}</td>
            <td>${p.stock}</td>
            <td>${p.active ? '<span class="tag tag-ok">Activo</span>' : '<span class="tag tag-off">Oculto</span>'}</td>
            <td class="inline-actions">
              <a class="btn" href="producto-form.html?id=${p.id}">Editar</a>
              <a class="btn" href="../marketplace/producto.html?id=${p.id}" target="_blank">Ver</a>
              <button class="btn btn-danger" type="button" data-del="${p.id}">Eliminar</button>
            </td>
          </tr>`
        )
        .join("");

      $$("[data-del]").forEach((btn) =>
        btn.addEventListener("click", () => {
          if (!confirm("¿Eliminar este producto?")) return;
          S.deleteProduct(btn.dataset.del);
          paint();
        })
      );
    };
    q?.addEventListener("input", paint);
    $("[data-reset-catalog]")?.addEventListener("click", () => {
      if (!confirm("Esto restaura el catálogo demo inicial. ¿Continuar?")) return;
      S.resetCatalog();
      paint();
    });
    paint();
  };

  const initForm = () => {
    if (page !== "form") return;
    const id = params.get("id");
    const existing = id ? S.getProduct(id) : null;
    mountShell(existing ? "productos" : "nuevo");
    $("[data-form-title]").textContent = existing ? "Editar producto" : "Subir producto";
    $("[data-form-sub]").textContent = existing
      ? "Actualiza ficha, precio, stock y visibilidad."
      : "Publica una nueva ficha en el marketplace.";

    const form = $("[data-product-form]");
    const catSelect = form.querySelector('[name="category"]');
    catSelect.innerHTML = categoryOptions(existing?.category || "hogar");

    if (existing) {
      form.title.value = existing.title;
      form.sku.value = existing.sku;
      form.price.value = existing.price;
      form.compareAt.value = existing.compareAt || "";
      form.stock.value = existing.stock;
      form.image.value = existing.image;
      form.description.value = existing.description;
      form.condition.value = existing.condition || "Nuevo";
      form.shippingFree.checked = !!existing.shippingFree;
      form.active.checked = existing.active !== false;
      form.featured.checked = !!existing.featured;
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const product = {
        id: existing?.id || `flo-${Date.now()}`,
        title: String(fd.get("title")).trim(),
        sku: String(fd.get("sku")).trim(),
        category: String(fd.get("category")),
        price: Number(fd.get("price")),
        compareAt: fd.get("compareAt") ? Number(fd.get("compareAt")) : null,
        stock: Number(fd.get("stock")),
        image: String(fd.get("image")).trim() || "../assets/producto-hogar.jpg",
        images: [String(fd.get("image")).trim() || "../assets/producto-hogar.jpg"],
        description: String(fd.get("description")).trim(),
        condition: String(fd.get("condition") || "Nuevo"),
        shippingFree: form.shippingFree.checked,
        active: form.active.checked,
        featured: form.featured.checked,
        sales: existing?.sales || 0,
        rating: existing?.rating || 5,
        reviews: existing?.reviews || 0,
      };
      S.upsertProduct(product);
      location.href = "productos.html";
    });
  };

  const initPrices = () => {
    if (page !== "precios") return;
    mountShell("precios");
    const paint = () => {
      const list = S.getProducts(true);
      $("[data-prices-table]").innerHTML = list
        .map(
          (p) => `<tr>
            <td><strong>${p.title}</strong><br /><span style="color:#667788;font-size:.8rem">${p.sku}</span></td>
            <td><input class="price-input" type="number" min="0" value="${p.price}" data-price="${p.id}" /></td>
            <td><input class="price-input" type="number" min="0" value="${p.compareAt || ""}" data-compare="${p.id}" placeholder="—" /></td>
            <td><input class="price-input" type="number" min="0" value="${p.stock}" data-stock="${p.id}" /></td>
            <td>
              <button class="btn btn-primary" type="button" data-save-price="${p.id}">Guardar</button>
            </td>
          </tr>`
        )
        .join("");

      $$("[data-save-price]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const id = btn.dataset.savePrice;
          const price = $(`[data-price="${id}"]`).value;
          const compare = $(`[data-compare="${id}"]`).value;
          const stock = $(`[data-stock="${id}"]`).value;
          S.updatePrice(id, price, compare);
          S.updateStock(id, stock);
          btn.textContent = "Guardado";
          setTimeout(() => (btn.textContent = "Guardar"), 1000);
        })
      );
    };

    $("[data-bulk-percent]")?.addEventListener("click", () => {
      const percent = Number(prompt("Variación porcentual (ej: 10 o -5)", "5"));
      if (Number.isNaN(percent)) return;
      S.getProducts(true).forEach((p) => {
        const next = Math.round(p.price * (1 + percent / 100));
        const compare = p.compareAt ? Math.round(p.compareAt * (1 + percent / 100)) : null;
        S.updatePrice(p.id, next, compare);
      });
      paint();
    });

    paint();
  };

  const initOrders = () => {
    if (page !== "pedidos") return;
    mountShell("pedidos");
    const orders = S.getOrders();
    $("[data-orders-table]").innerHTML = orders.length
      ? orders
          .map((o) => {
            const items = (o.items || [])
              .map((i) => `${i.qty}× ${i.title}`)
              .join("<br />");
            const ship = o.shipping
              ? `${o.shipping.carrier || "Blue Express"} · ${o.shipping.service || "—"} · ${S.formatCLP(o.shipping.price || 0)}`
              : "Sin despacho";
            return `<tr>
              <td>${o.id}<br /><span style="color:#667788;font-size:.8rem">${new Date(o.createdAt).toLocaleString("es-CL")}</span></td>
              <td>
                <strong>${o.buyer?.nombre || "—"}</strong><br />
                ${o.buyer?.email || ""}<br />
                ${o.buyer?.telefono || ""}<br />
                <span style="color:#667788;font-size:.8rem">${o.buyer?.comuna || ""} ${o.buyer?.direccion || ""}</span>
              </td>
              <td>${items}<br /><span style="color:#667788;font-size:.8rem">${ship}</span></td>
              <td>${S.formatCLP(o.total)}</td>
              <td><span class="tag tag-ok">${o.status}</span></td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="5" class="empty">No hay pedidos todavía. Se crean desde el carrito del marketplace.</td></tr>`;
  };

  initDashboard();
  initProducts();
  initForm();
  initPrices();
  initOrders();
})();
