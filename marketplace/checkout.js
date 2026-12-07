(() => {
  const S = window.FlomaiStore;
  if (!S) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  let paymentConfig = null;
  let mpBrickController = null;
  let paypalRendered = false;
  let currentOrder = null;
  let shippingOptions = [];
  let selectedShipping = null;

  const setStatus = (msg, isError = false) => {
    const el = $("[data-pay-status]");
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || "";
    el.classList.toggle("is-error", Boolean(isError));
  };

  const setFallback = (sel, visible) => {
    const el = $(sel);
    if (!el) return;
    el.classList.toggle("is-visible", Boolean(visible));
  };

  const productsTotal = () => S.cartTotal();
  const shippingTotal = () => Number(selectedShipping?.price || 0);
  const grandTotal = () => productsTotal() + shippingTotal();

  const estimatedWeight = () => {
    const qty = S.cartCount() || 1;
    return Math.max(0.5, qty * 0.4);
  };

  const getBuyer = () => {
    const form = $("[data-checkout-form]");
    if (!form) return null;
    const fd = new FormData(form);
    const buyer = {
      nombre: String(fd.get("nombre") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      telefono: String(fd.get("telefono") || "").trim(),
      direccion: String(fd.get("direccion") || "").trim(),
      comuna: String(fd.get("comuna") || "").trim(),
      region: String(fd.get("region") || "Valparaíso").trim(),
      empresa: String(fd.get("empresa") || "").trim(),
    };
    if (!buyer.nombre || !buyer.email || !buyer.telefono || !buyer.direccion || !buyer.comuna) {
      return null;
    }
    return buyer;
  };

  const orderPayload = (buyer, method) => ({
    buyer,
    paymentMethod: method,
    shipping: selectedShipping
      ? {
          id: selectedShipping.id,
          carrier: selectedShipping.carrier,
          service: selectedShipping.service,
          code: selectedShipping.code,
          price: selectedShipping.price,
          eta: selectedShipping.eta,
        }
      : null,
    items: S.cartDetails().map((i) => ({
      id: i.id,
      title: i.product.title,
      qty: i.qty,
      price: i.product.price,
      image: i.product.image,
    })),
    subtotal: productsTotal(),
    shippingTotal: shippingTotal(),
    total: grandTotal(),
  });

  const ensureOrder = (buyer, method) => {
    if (!selectedShipping) {
      setStatus("Elige una opción de despacho Blue Express.", true);
      return null;
    }

    const payload = orderPayload(buyer, method);

    if (currentOrder && currentOrder.status === "esperando_pago") {
      S.updateOrder(currentOrder.id, {
        ...payload,
        status: "esperando_pago",
      });
      currentOrder = S.getOrder(currentOrder.id);
      return currentOrder;
    }

    currentOrder = S.placeOrder(buyer, {
      status: "esperando_pago",
      paymentMethod: method,
      clearCart: false,
      deductStock: false,
    });
    if (currentOrder) {
      S.updateOrder(currentOrder.id, payload);
      currentOrder = S.getOrder(currentOrder.id);
    }
    return currentOrder;
  };

  const markPaid = (orderId, provider, providerRef) => {
    const order = S.getOrder(orderId);
    if (order && order.status !== "pagado" && Array.isArray(order.items)) {
      order.items.forEach((item) => {
        const product = S.getProduct(item.id);
        if (product) S.updateStock(item.id, Math.max(0, product.stock - item.qty));
      });
    }
    S.updateOrder(orderId, {
      status: "pagado",
      paymentMethod: provider,
      providerRef: providerRef || null,
      shipping: selectedShipping,
      paidAt: new Date().toISOString(),
    });
    S.clearCart();
    currentOrder = null;

    $("[data-checkout-panel]")?.setAttribute("hidden", "");
    const success = $("[data-success-panel]");
    if (success) {
      success.hidden = false;
      const shipTxt = selectedShipping
        ? ` Despacho: ${selectedShipping.service} (${selectedShipping.carrier}).`
        : "";
      $("[data-success-msg]").textContent =
        `Pago confirmado. Pedido ${orderId}.${shipTxt} Te contactaremos para coordinar.`;
    }
    paintCart();
    setStatus("");
  };

  const updateTotalsUi = () => {
    const productsEl = $("[data-products-total]");
    const shipEl = $("[data-shipping-total]");
    const totalEl = $("[data-summary-total]");
    if (productsEl) productsEl.textContent = S.formatCLP(productsTotal());
    if (shipEl) {
      shipEl.textContent = selectedShipping
        ? selectedShipping.price === 0
          ? "Gratis"
          : S.formatCLP(selectedShipping.price)
        : "—";
    }
    if (totalEl) totalEl.textContent = S.formatCLP(grandTotal());
  };

  const paintShippingOptions = () => {
    const box = $("[data-ship-options]");
    const help = $("[data-ship-help]");
    if (!box) return;

    if (!shippingOptions.length) {
      box.innerHTML = "";
      if (help) help.textContent = "Ingresa tu comuna y pulsa Calcular.";
      return;
    }

    if (help) help.textContent = "Elige cómo quieres recibir tu pedido.";
    box.innerHTML = shippingOptions
      .map((opt) => {
        const selected = selectedShipping?.id === opt.id;
        return `<label class="ck-ship-option ${selected ? "is-selected" : ""}">
          <input type="radio" name="shipping" value="${opt.id}" ${selected ? "checked" : ""} />
          <span>
            <strong>${opt.service}</strong>
            <small>${opt.carrier} · ${opt.eta}<br />${opt.description || ""}</small>
          </span>
          <span class="ship-price">${opt.price === 0 ? "Gratis" : S.formatCLP(opt.price)}</span>
        </label>`;
      })
      .join("");

    $$('input[name="shipping"]').forEach((input) => {
      input.addEventListener("change", () => {
        selectedShipping = shippingOptions.find((o) => o.id === input.value) || null;
        paintShippingOptions();
        updateTotalsUi();
        currentOrder = null;
        refreshPaymentWidgets();
      });
    });
  };

  const quoteShipping = async () => {
    const comuna = $("[data-comuna]")?.value?.trim();
    const direccion = $("[name='direccion']")?.value?.trim() || "";
    const region = $("[name='region']")?.value?.trim() || "Valparaíso";
    const help = $("[data-ship-help]");
    const box = $("[data-ship-options]");

    if (!comuna) {
      if (help) help.textContent = "Escribe tu comuna para cotizar Blue Express.";
      return;
    }
    if (!S.cartCount()) return;

    if (help) help.textContent = "Cotizando con Blue Express…";
    if (box) box.innerHTML = "";

    try {
      const res = await fetch("../api/bluexpress-quote.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comuna,
          region,
          direccion,
          cartTotal: productsTotal(),
          weightKg: estimatedWeight(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !Array.isArray(data.options) || !data.options.length) {
        throw new Error(data.error || "No hay tarifas disponibles");
      }

      shippingOptions = data.options;
      selectedShipping = shippingOptions[0];
      paintShippingOptions();
      updateTotalsUi();
      if (help) {
        help.textContent =
          data.source === "bluexpress"
            ? "Tarifas en vivo Blue Express."
            : data.message || "Tarifas estimadas Blue Express.";
      }
      currentOrder = null;
      await refreshPaymentWidgets();
    } catch (err) {
      shippingOptions = [];
      selectedShipping = null;
      paintShippingOptions();
      updateTotalsUi();
      if (help) help.textContent = err.message || "No se pudo cotizar el despacho.";
    }
  };

  const paintCart = () => {
    const list = $("[data-cart-list]");
    const count = $("[data-summary-count]");
    const items = S.cartDetails();

    if (count) count.textContent = String(S.cartCount());
    updateTotalsUi();

    if (!list) return;

    if (!items.length) {
      list.innerHTML = `<div class="ck-empty">Tu carrito está vacío. <a href="index.html">Volver al marketplace</a></div>`;
      return;
    }

    list.innerHTML = items
      .map(
        (i) => `<article class="ck-item">
          <div class="ck-item-media" style="width:72px;height:72px;max-width:72px;max-height:72px;overflow:hidden;flex:0 0 72px;position:relative;border-radius:12px;">
            <img class="ck-thumb" src="${i.product.image}" alt="" width="72" height="72" style="width:72px;height:72px;max-width:72px;max-height:72px;object-fit:cover;display:block;" />
          </div>
          <div class="ck-item-info">
            <h3>${i.product.title}</h3>
            <p class="price">${S.formatCLP(i.product.price)} c/u</p>
            <div class="ck-controls">
              <button type="button" data-dec="${i.id}" aria-label="Menos">−</button>
              <span>${i.qty}</span>
              <button type="button" data-inc="${i.id}" aria-label="Más">+</button>
              <button type="button" class="remove" data-remove="${i.id}">Quitar</button>
            </div>
          </div>
          <div class="ck-item-total">${S.formatCLP(i.lineTotal)}</div>
        </article>`
      )
      .join("");

    $$("[data-remove]").forEach((btn) =>
      btn.addEventListener("click", () => {
        S.setCartQty(btn.dataset.remove, 0);
        currentOrder = null;
        paintCart();
        quoteShipping();
      })
    );
    $$("[data-inc]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const item = S.getCart().find((x) => x.id === btn.dataset.inc);
        S.setCartQty(btn.dataset.inc, (item?.qty || 1) + 1);
        currentOrder = null;
        paintCart();
        quoteShipping();
      })
    );
    $$("[data-dec]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const item = S.getCart().find((x) => x.id === btn.dataset.dec);
        S.setCartQty(btn.dataset.dec, (item?.qty || 1) - 1);
        currentOrder = null;
        paintCart();
        quoteShipping();
      })
    );
  };

  const switchTab = (tab) => {
    $$("[data-pay-tab]").forEach((btn) =>
      btn.classList.toggle("is-active", btn.dataset.payTab === tab)
    );
    $$("[data-pay-panel]").forEach((panel) =>
      panel.classList.toggle("is-active", panel.dataset.payPanel === tab)
    );
    if (tab === "paypal") renderPayPal();
  };

  const loadConfig = async () => {
    const res = await fetch("../api/public-config.php");
    paymentConfig = await res.json();
    return paymentConfig;
  };

  const mountMercadoPagoBrick = async () => {
    const amount = grandTotal();
    const box = $("#mpPaymentBrick");
    if (!box) return;

    if (!paymentConfig?.mercadopago?.ready || !window.MercadoPago) {
      setFallback("[data-mp-fallback]", true);
      box.innerHTML = "";
      return;
    }
    setFallback("[data-mp-fallback]", false);
    if (!amount || !S.cartCount()) {
      box.innerHTML = "";
      return;
    }

    if (mpBrickController?.unmount) {
      try {
        mpBrickController.unmount();
      } catch (_) {}
    }
    box.innerHTML = "";

    const mp = new MercadoPago(paymentConfig.mercadopago.public_key, { locale: "es-CL" });
    mpBrickController = await mp.bricks().create("payment", "mpPaymentBrick", {
      initialization: {
        amount,
        payer: {
          email: $("[data-checkout-form] [name='email']")?.value || undefined,
        },
      },
      customization: {
        paymentMethods: {
          maxInstallments: 12,
          creditCard: "all",
          debitCard: "all",
          ticket: "all",
          bankTransfer: "all",
        },
      },
      callbacks: {
        onReady: () => setStatus(""),
        onError: (err) => setStatus(err?.message || "Error en el formulario de pago", true),
        onSubmit: ({ formData }) =>
          new Promise(async (resolve, reject) => {
            try {
              const buyer = getBuyer();
              if (!buyer) {
                setStatus("Completa tus datos y comuna.", true);
                reject();
                return;
              }
              if (!selectedShipping) {
                setStatus("Elige despacho Blue Express.", true);
                reject();
                return;
              }

              const order = ensureOrder(buyer, "mercadopago");
              if (!order) {
                reject();
                return;
              }
              setStatus("Procesando pago…");

              const paymentForm = {
                ...formData,
                transaction_amount: grandTotal(),
              };

              const res = await fetch("../api/process-mercadopago-card.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: order.id,
                  buyer,
                  amount: grandTotal(),
                  formData: paymentForm,
                }),
              });
              const data = await res.json();
              if (!res.ok || !data.ok) throw new Error(data.error || "No se pudo procesar el pago");

              if (data.status === "approved") {
                markPaid(order.id, "mercadopago", data.paymentId);
                resolve();
              } else if (data.status === "in_process" || data.status === "pending") {
                S.updateOrder(order.id, { status: "pendiente", providerRef: data.paymentId });
                setStatus("Pago pendiente de acreditación.", false);
                resolve();
              } else {
                throw new Error(`Pago ${data.status}. Intenta con otra tarjeta.`);
              }
            } catch (err) {
              setStatus(err.message || "Error al pagar", true);
              reject();
            }
          }),
      },
    });
  };

  const renderPayPal = async () => {
    const holder = $("#paypalButtons");
    if (!holder) return;

    if (!paymentConfig?.paypal?.ready) {
      setFallback("[data-pp-fallback]", true);
      holder.innerHTML = "";
      return;
    }
    setFallback("[data-pp-fallback]", false);

    if (!window.paypal) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
          paymentConfig.paypal.client_id
        )}&currency=USD&intent=capture`;
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
      });
    }

    if (paypalRendered) {
      holder.innerHTML = "";
      paypalRendered = false;
    }

    if (!grandTotal()) {
      holder.innerHTML = "";
      return;
    }

    window.paypal
      .Buttons({
        style: { layout: "vertical", color: "gold", shape: "rect", label: "pay" },
        createOrder: async () => {
          const buyer = getBuyer();
          if (!buyer) {
            setStatus("Completa tus datos y comuna.", true);
            throw new Error("Datos incompletos");
          }
          if (!selectedShipping) {
            setStatus("Elige despacho Blue Express.", true);
            throw new Error("Sin despacho");
          }
          const order = ensureOrder(buyer, "paypal");
          if (!order) throw new Error("No se pudo crear el pedido");

          // Include shipping as an extra line for PayPal conversion
          const items = [
            ...order.items,
            {
              id: "shipping",
              title: `Despacho ${selectedShipping.service}`,
              qty: 1,
              price: selectedShipping.price,
            },
          ];

          const res = await fetch("../api/create-paypal.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: order.id,
              buyer,
              items,
              total: grandTotal(),
            }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok || !data.paypalOrderId) {
            throw new Error(data.error || "No se pudo crear la orden PayPal");
          }
          S.updateOrder(order.id, { providerRef: data.paypalOrderId });
          return data.paypalOrderId;
        },
        onApprove: async (data) => {
          setStatus("Confirmando PayPal…");
          const res = await fetch("../api/capture-paypal.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paypalOrderId: data.orderID }),
          });
          const result = await res.json();
          if (!res.ok || !result.ok) throw new Error(result.error || "No se pudo capturar PayPal");
          const localOrder =
            currentOrder || S.getOrders().find((o) => o.providerRef === data.orderID);
          if (localOrder) markPaid(localOrder.id, "paypal", data.orderID);
          else setStatus("Pago PayPal recibido.", false);
        },
        onError: (err) => setStatus(err?.message || "Error PayPal", true),
        onCancel: () => setStatus("Pago cancelado."),
      })
      .render("#paypalButtons");

    paypalRendered = true;
  };

  const refreshPaymentWidgets = async () => {
    if (!S.cartCount()) {
      if ($("#mpPaymentBrick")) $("#mpPaymentBrick").innerHTML = "";
      if ($("#paypalButtons")) $("#paypalButtons").innerHTML = "";
      return;
    }
    await mountMercadoPagoBrick();
    const active = $("[data-pay-tab].is-active")?.dataset.payTab;
    if (active === "paypal") await renderPayPal();
  };

  const init = async () => {
    paintCart();
    $$("[data-pay-tab]").forEach((btn) =>
      btn.addEventListener("click", () => switchTab(btn.dataset.payTab))
    );
    $("[data-ship-refresh]")?.addEventListener("click", quoteShipping);
    $("[data-comuna]")?.addEventListener("blur", quoteShipping);

    try {
      await loadConfig();
    } catch (_) {
      setStatus("No se pudo cargar la configuración de pagos.", true);
    }

    await refreshPaymentWidgets();

    $("[data-checkout-form]")?.addEventListener("change", () => {
      clearTimeout(window.__flomaiPayT);
      window.__flomaiPayT = setTimeout(() => refreshPaymentWidgets(), 400);
    });
  };

  init();
})();
