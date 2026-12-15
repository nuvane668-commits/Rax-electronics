// RAX ELECTRONICS
// Add only products that have been verified as actual stock.
const SHOP_WHATSAPP = "254745973279"; // Add the business WhatsApp number later, country code included.

const products = [
  {
    id: 1,
    name: "Type-C Charging System",
    category: "Charging",
    price: 250,
    stock: null,
    image: "assets/images/charging/type-c-charging-system.jpg"
  }
];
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
        ${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy">` : p.icon || "🔧"}
      </div>
      <div class="product-info">
        <h3>${escapeHTML(p.name)}</h3>
        <p>${escapeHTML(p.category)}${p.brand ? " · " + escapeHTML(p.brand) : ""}</p>
        <p>${p.model ? "Fits: " + escapeHTML(p.model) : ""}</p>
        <div class="price">${money(p.price)}</div>
        <p>${p.stock === null ? "Availability to be confirmed" : p.stock > 0 ? "Available: " + p.stock : "Out of stock"}</p>
        <button class="add-button" onclick="addToCart(${Number(p.id)})" ${p.stock === 0 ? "disabled" : ""}>Add to Cart</button>
      </div>
    </article>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}

function filterCategory(category) {
  document.getElementById("category-filter").value = category;
  renderProducts();
  document.getElementById("products").scrollIntoView({behavior:"smooth"});
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product || product.stock === 0) return;

  const item = cart.find(p => p.id === id);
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
  const item = cart.find(p => p.id === id);
  const product = products.find(p => p.id === id);
  if (!item || !product) return;

  item.quantity += amount;
  if (item.quantity <= 0) cart = cart.filter(p => p.id !== id);
  if (product.stock !== null && item.quantity > product.stock) item.quantity = product.stock;
  updateCart();
}

function updateCart() {
  document.getElementById("cart-count").textContent =
    cart.reduce((sum,p) => sum + p.quantity,0);

  document.getElementById("cart-items").innerHTML = cart.map(p => `
    <div class="cart-row">
      <strong>${escapeHTML(p.name)}</strong>
      <p>${money(p.price)} × ${p.quantity}</p>
      <button onclick="changeQuantity(${p.id},-1)">−</button>
      <button onclick="changeQuantity(${p.id},1)">+</button>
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
    alert("WhatsApp ordering is not configured yet. Please contact the shop owner to add the business number.");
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
  const phone = input.value.replace(/[\\s-]/g, "");
  const validKenyanPhone = /^(?:\\+254|254|0)(?:7|1)\\d{8}$/.test(phone);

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
