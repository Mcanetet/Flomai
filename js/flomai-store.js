(() => {
  const STORAGE_KEY = "flomai_marketplace_v1";
  const CART_KEY = "flomai_cart_v1";
  const AUTH_KEY = "flomai_admin_auth";
  const ORDERS_KEY = "flomai_orders_v1";

  const seedProducts = [
    {
      id: "flo-001",
      title: "Perfume árabe oriental — pack mayorista",
      category: "perfumes",
      price: 18990,
      compareAt: 22990,
      stock: 120,
      sku: "PERF-ARB-01",
      condition: "Nuevo",
      shippingFree: true,
      sales: 248,
      rating: 4.8,
      reviews: 64,
      image: "../assets/producto-perfumes.jpg",
      images: ["../assets/producto-perfumes.jpg"],
      description:
        "Línea de fragancias árabes para retail y mayoristas. Aroma profundo, presentación comercial y rotación alta en góndola.",
      active: true,
      featured: true,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-002",
      title: "Papel higiénico premium — fardo institucional",
      category: "higiene",
      price: 14990,
      compareAt: 16990,
      stock: 340,
      sku: "PH-INST-24",
      condition: "Nuevo",
      shippingFree: true,
      sales: 512,
      rating: 4.7,
      reviews: 119,
      image: "../assets/producto-papel-higienico.jpg",
      images: ["../assets/producto-papel-higienico.jpg"],
      description:
        "Papel higiénico para comercios, instituciones y redes de distribución. Ideal para reposición continua.",
      active: true,
      featured: true,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-003",
      title: "Toallas adsorbentes de alto rendimiento",
      category: "higiene",
      price: 9990,
      compareAt: 11990,
      stock: 210,
      sku: "TA-HR-12",
      condition: "Nuevo",
      shippingFree: true,
      sales: 186,
      rating: 4.6,
      reviews: 41,
      image: "../assets/producto-toallas-adsorbentes.jpg",
      images: ["../assets/producto-toallas-adsorbentes.jpg"],
      description:
        "Toallas adsorbentes para hogar, food service y operaciones de limpieza con alta absorción.",
      active: true,
      featured: false,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-004",
      title: "Pañales de adultos — caja mayorista",
      category: "cuidado",
      price: 24990,
      compareAt: 27990,
      stock: 95,
      sku: "PA-ADU-M",
      condition: "Nuevo",
      shippingFree: true,
      sales: 133,
      rating: 4.5,
      reviews: 28,
      image: "../assets/producto-panales-adultos.jpg",
      images: ["../assets/producto-panales-adultos.jpg"],
      description:
        "Pañales de adultos para farmacias, residencias y canales institucionales. Distribución especializada.",
      active: true,
      featured: true,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-005",
      title: "Apósitos absorbentes — pack clínico",
      category: "cuidado",
      price: 7990,
      compareAt: 8990,
      stock: 160,
      sku: "AP-CLI-40",
      condition: "Nuevo",
      shippingFree: false,
      sales: 97,
      rating: 4.4,
      reviews: 19,
      image: "../assets/producto-apositos.jpg",
      images: ["../assets/producto-apositos.jpg"],
      description:
        "Apósitos para canales de salud y retail con reposición programada.",
      active: true,
      featured: false,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-006",
      title: "Toallas desinfectantes — pack multipack",
      category: "limpieza",
      price: 6990,
      compareAt: 8490,
      stock: 275,
      sku: "TD-MUL-06",
      condition: "Nuevo",
      shippingFree: true,
      sales: 301,
      rating: 4.7,
      reviews: 73,
      image: "../assets/producto-toallas-desinfectantes.jpg",
      images: ["../assets/producto-toallas-desinfectantes.jpg"],
      description:
        "Toallas desinfectantes para oficinas, clínicas, retail y operaciones de servicio.",
      active: true,
      featured: true,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-007",
      title: "Línea hogar — kit reposición góndola",
      category: "hogar",
      price: 12990,
      compareAt: 14990,
      stock: 88,
      sku: "HG-KIT-01",
      condition: "Nuevo",
      shippingFree: true,
      sales: 74,
      rating: 4.3,
      reviews: 15,
      image: "../assets/producto-hogar.jpg",
      images: ["../assets/producto-hogar.jpg"],
      description:
        "Productos de hogar para góndola y reposición mayorista con foco en rotación.",
      active: true,
      featured: false,
      updatedAt: "2026-03-07",
    },
    {
      id: "flo-008",
      title: "Línea limpieza — pack institucional",
      category: "limpieza",
      price: 15990,
      compareAt: 17990,
      stock: 140,
      sku: "LM-INST-08",
      condition: "Nuevo",
      shippingFree: true,
      sales: 158,
      rating: 4.6,
      reviews: 36,
      image: "../assets/producto-limpieza.jpg",
      images: ["../assets/producto-limpieza.jpg"],
      description:
        "Insumos de limpieza para empresas, instituciones y redes comerciales.",
      active: true,
      featured: false,
      updatedAt: "2026-03-07",
    },
  ];

  const categories = [
    { id: "all", name: "Todas" },
    { id: "perfumes", name: "Perfumes árabes" },
    { id: "hogar", name: "Hogar" },
    { id: "limpieza", name: "Limpieza" },
    { id: "higiene", name: "Higiene" },
    { id: "cuidado", name: "Cuidado adulto" },
  ];

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const write = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const ensureProducts = () => {
    const current = read(STORAGE_KEY, null);
    if (!current || !Array.isArray(current.products) || !current.products.length) {
      const data = { products: seedProducts, version: 1 };
      write(STORAGE_KEY, data);
      return data;
    }
    return current;
  };

  const getProducts = (includeInactive = false) => {
    const { products } = ensureProducts();
    return includeInactive ? products : products.filter((p) => p.active !== false);
  };

  const saveProducts = (products) => {
    write(STORAGE_KEY, { products, version: 1 });
  };

  const getProduct = (id) => getProducts(true).find((p) => p.id === id) || null;

  const upsertProduct = (product) => {
    const products = getProducts(true);
    const idx = products.findIndex((p) => p.id === product.id);
    const next = {
      ...product,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (idx >= 0) products[idx] = { ...products[idx], ...next };
    else products.unshift(next);
    saveProducts(products);
    return next;
  };

  const deleteProduct = (id) => {
    saveProducts(getProducts(true).filter((p) => p.id !== id));
  };

  const updatePrice = (id, price, compareAt) => {
    const product = getProduct(id);
    if (!product) return null;
    return upsertProduct({
      ...product,
      price: Number(price),
      compareAt: compareAt === "" || compareAt == null ? null : Number(compareAt),
    });
  };

  const updateStock = (id, stock) => {
    const product = getProduct(id);
    if (!product) return null;
    return upsertProduct({ ...product, stock: Number(stock) });
  };

  const formatCLP = (value) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);

  const installmentText = (price) => {
    const cuota = Math.round(Number(price) / 6);
    return `6 cuotas de ${formatCLP(cuota)} sin interés`;
  };

  const getCart = () => read(CART_KEY, []);
  const saveCart = (items) => write(CART_KEY, items);

  const addToCart = (productId, qty = 1) => {
    const product = getProduct(productId);
    if (!product || !product.active) return getCart();
    const cart = getCart();
    const existing = cart.find((i) => i.id === productId);
    if (existing) existing.qty += qty;
    else cart.push({ id: productId, qty });
    saveCart(cart);
    return cart;
  };

  const setCartQty = (productId, qty) => {
    let cart = getCart();
    if (qty <= 0) cart = cart.filter((i) => i.id !== productId);
    else {
      const item = cart.find((i) => i.id === productId);
      if (item) item.qty = qty;
    }
    saveCart(cart);
    return cart;
  };

  const cartDetails = () => {
    return getCart()
      .map((item) => {
        const product = getProduct(item.id);
        if (!product) return null;
        return {
          ...item,
          product,
          lineTotal: product.price * item.qty,
        };
      })
      .filter(Boolean);
  };

  const cartCount = () => getCart().reduce((sum, i) => sum + i.qty, 0);

  const cartTotal = () =>
    cartDetails().reduce((sum, i) => sum + i.lineTotal, 0);

  const placeOrder = (buyer, options = {}) => {
    const {
      status = "nuevo",
      paymentMethod = "manual",
      clearCart = true,
      deductStock = true,
    } = options;
    const items = cartDetails();
    if (!items.length) return null;
    const orders = read(ORDERS_KEY, []);
    const order = {
      id: `ORD-${Date.now()}`,
      createdAt: new Date().toISOString(),
      buyer,
      items: items.map((i) => ({
        id: i.id,
        title: i.product.title,
        qty: i.qty,
        price: i.product.price,
        image: i.product.image,
      })),
      total: cartTotal(),
      status,
      paymentMethod,
    };
    if (deductStock) {
      items.forEach((i) => {
        const p = getProduct(i.id);
        if (p) updateStock(i.id, Math.max(0, p.stock - i.qty));
      });
    }
    orders.unshift(order);
    write(ORDERS_KEY, orders);
    if (clearCart) saveCart([]);
    return order;
  };

  const updateOrder = (id, patch) => {
    const orders = read(ORDERS_KEY, []);
    const idx = orders.findIndex((o) => o.id === id);
    if (idx < 0) return null;
    orders[idx] = { ...orders[idx], ...patch, updatedAt: new Date().toISOString() };
    write(ORDERS_KEY, orders);
    return orders[idx];
  };

  const getOrder = (id) => getOrders().find((o) => o.id === id) || null;

  const getOrders = () => read(ORDERS_KEY, []);

  const clearCart = () => saveCart([]);

  const login = (user, pass) => {
    if (user === "admin" && pass === "flomai2021") {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify({ user, at: Date.now() }));
      return true;
    }
    return false;
  };

  const logout = () => sessionStorage.removeItem(AUTH_KEY);
  const isAuthed = () => Boolean(sessionStorage.getItem(AUTH_KEY));

  const requireAuth = (redirect = "index.html") => {
    if (!isAuthed()) {
      window.location.href = redirect;
      return false;
    }
    return true;
  };

  const stats = () => {
    const products = getProducts(true);
    const active = products.filter((p) => p.active);
    const lowStock = products.filter((p) => p.stock <= 20);
    const orders = getOrders();
    const revenue = orders.reduce((s, o) => s + (o.total || 0), 0);
    return {
      totalProducts: products.length,
      activeProducts: active.length,
      lowStock: lowStock.length,
      orders: orders.length,
      revenue,
      inventoryValue: products.reduce((s, p) => s + p.price * p.stock, 0),
    };
  };

  const resetCatalog = () => {
    write(STORAGE_KEY, { products: seedProducts, version: 1 });
  };

  window.FlomaiStore = {
    categories,
    seedProducts,
    ensureProducts,
    getProducts,
    getProduct,
    upsertProduct,
    deleteProduct,
    updatePrice,
    updateStock,
    formatCLP,
    installmentText,
    getCart,
    addToCart,
    setCartQty,
    cartDetails,
    cartCount,
    cartTotal,
    placeOrder,
    updateOrder,
    getOrder,
    getOrders,
    clearCart,
    login,
    logout,
    isAuthed,
    requireAuth,
    stats,
    resetCatalog,
  };

  ensureProducts();
})();
