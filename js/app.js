// RAX ELECTRONICS — SUPABASE CONNECTED
const SHOP_WHATSAPP = "254745973279";

const localProducts = [
  {
    id: 1,
    name: "Type-C Charging System",
    category: "Charging",
    price: 250,
    stock: null,
    image: "assets/images/charging/type-c-charging-system.jpg"
  }
];

let products = [...localProducts];
let cart = [];

const money = amount =>
  "KSh " + Number(amount).toLocaleString("en-KE");

function renderProducts() {
  const search = document.getElementById("search").value.trim().toLowerCase();
  const category = document.getElementById("category-filter").value;

  const filtered = products.filter(p =>
    (p.name + " " + p.category + " " + (p.brand || "") + " " + (p.model || "")).toLowerCase().includes(search) &&
    (category === "All" || category === p.category)
  );

  const grid = document.getElementById("product-grid");

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-catalogue">
        <div>📦</div>
        <h3>Our catalogue is being updated</h3>
        <p>Contact us with your phone brand, model and required part. We'll help confirm availability.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <article class="product-card">
      <div class="product-image">
        ${p.image
          ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy">`
          : p.icon || "🔧"}
      </div>
      <div class="product-info">
        <h3>${escapeHTML(p.name)}</h3>
        <p>${escapeHTML(p.category)}${p.brand ? " · " + escapeHTML(p.brand) : ""}</p>
        <p>${p.model ? "Fits: " + escapeHTML(p.model) : ""}</p>
        <div class="price">${money(p.price)}</div>
        <p>${p.stock === null ? "Availability to be confirmed" : p.stock > 0 ? "Available: " + p.stock : "Out of stock"}</p>
        <button class="add-button" onclick="addToCart('${escapeHTML(String(p.id))}')" ${p.stock === 0 ? "disabled" : ""}>Add to Cart</button>
      </div>
    </article>
  `).join("");
}

async function loadCloudProducts() {
  const config = window.RAX_SUPABASE_CONFIG;

  if (!config || !config.url || !config.publishableKey) {
    console.warn("Supabase configuration unavailable. Using local products.");
    renderProducts();
    return;
  }

  try {
    const endpoint =
      config.url + "/rest/v1/products?select=id,name,category,price,stock,image_url,active&active=eq.true&order=created_at.desc";

    const response = await fetch(endpoint, {
      headers: {
        apikey: config.publishableKey,
        Authorization: "Bearer " + config.publishableKey
      }
    });

    if (!response.ok) {
      throw new Error("Supabase returned HTTP " + response.status);
    }

    const cloudProducts = await response.json();

    products = cloudProducts.map(p => ({
      id: String(p.id),
      name: p.name,
      category: p.category,
      price: Number(p.price),
      stock: p.stock === null ? null : Number(p.stock),
      image: p.image_url || (
        p.name === "Type-C Charging System"
          ? "assets/images/charging/type-c-charging-system.jpg"
          : p.name === "Micro Charging System"
            ? "assets/images/charging/type-d-charging-system.jpg"
            : p.name === "Round Mouthpiece"
              ? "assets/images/mouthpieces/round-mouthpiece.jpg"
              : ""
      ),
      brand: p.brand || "",
      model: p.model || ""
    }));

    renderProducts();
    updateCart();
    console.log("RAX cloud catalogue loaded:", products.length, "products");
  } catch (error) {
    console.error("Could not load cloud catalogue:", error);
    products = [...localProducts];
    renderProducts();
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}

function searchAndShowProducts() {
  renderProducts();
  document.getElementById("products").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function filterCategory(category) {
  document.getElementById("category-filter").value = category;
  renderProducts();
  document.getElementById("products").scrollIntoView({behavior:"smooth"});
}

function addToCart(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product || product.stock === 0) return;

  const item = cart.find(p => String(p.id) === String(id));

  if (item) {
    if (product.stock !== null && item.quantity >= product.stock) {
      alert("You have reached the available stock quantity.");
      return;
    }
    item.quantity++;
  } else {
    cart.push({...product, quantity:1});
  }

  updateCart();
}

function changeQuantity(id, amount) {
  const item = cart.find(p => String(p.id) === String(id));
  const product = products.find(p => String(p.id) === String(id));
  if (!item || !product) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(p => String(p.id) !== String(id));
  }

  if (product.stock !== null && item.quantity > product.stock) {
    item.quantity = product.stock;
  }

  updateCart();
}

function updateCart() {
  document.getElementById("cart-count").textContent =
    cart.reduce((sum,p) => sum + p.quantity,0);

  document.getElementById("cart-items").innerHTML = cart.map(p => `
    <div class="cart-row">
      <strong>${escapeHTML(p.name)}</strong>
      <p>${money(p.price)} × ${p.quantity}</p>
      <button onclick="changeQuantity('${escapeHTML(String(p.id))}',-1)">−</button>
      <button onclick="changeQuantity('${escapeHTML(String(p.id))}',1)">+</button>
    </div>
  `).join("") || "<p>Your cart is empty.</p>";

  const total = cart.reduce((sum,p) => sum + p.price*p.quantity,0);
  document.getElementById("cart-total").textContent = "Total: " + money(total);

  const mpesaTotal = document.getElementById("mpesa-total");
  if (mpesaTotal) mpesaTotal.textContent = money(total);
}

function toggleCart() {
  document.getElementById("cart-panel").classList.toggle("hidden");
}

function sendWhatsApp(message) {
  if (!SHOP_WHATSAPP) {
    alert("WhatsApp ordering is not configured yet.");
    return;
  }

  const number = SHOP_WHATSAPP.replace(/\D/g, "");
  if (!number) {
    alert("The shop WhatsApp number needs to be configured.");
    return;
  }

  window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(message), "_blank");
}

function startMpesaPayment() {
  if (!cart.length) {
    alert("Your shopping cart is empty.");
    return;
  }

  const input = document.getElementById("mpesa-phone");
  const status = document.getElementById("mpesa-status");
  const phone = input.value.replace(/[\s-]/g, "");
  const validKenyanPhone = /^(?:\+254|254|0)(?:7|1)\d{8}$/.test(phone);

  if (!validKenyanPhone) {
    status.textContent = "Please enter a valid Kenyan M-Pesa number, for example 07XXXXXXXX.";
    input.focus();
    return;
  }

  status.textContent =
    "Your phone number looks valid, but live STK Push is not connected yet. No money has been requested. Please use Send Order Enquiry to confirm your order.";
}

function checkout() {
  if (!cart.length) {
    alert("Your shopping cart is empty.");
    return;
  }

  const lines = cart.map(p =>
    `${p.name} x ${p.quantity} - ${money(p.price * p.quantity)}`
  );

  const total = cart.reduce((sum,p) => sum + p.price*p.quantity,0);

  sendWhatsApp("Hello RAX ELECTRONICS. I would like to enquire about this order:\n\n" +
    lines.join("\n") + "\n\nEstimated total: " + money(total) +
    "\nPlease confirm stock, final price and delivery.");
}

function contactShop() {
  sendWhatsApp("Hello RAX ELECTRONICS. I would like to enquire about a phone spare part or repair. My phone brand/model is: ");
}

document.getElementById("year").textContent = new Date().getFullYear();
renderProducts();
updateCart();
loadCloudProducts();
