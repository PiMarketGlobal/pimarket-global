// =====================================
// PiMarket Global - Main Application
// =====================================

let piReady = false;
let accessToken = null;
let piUser = null;

const loginButton = document.getElementById("login");
const sellButton = document.getElementById("sell");
const listingsEl = document.getElementById("listings");
const titleInput = document.getElementById("title");
const priceInput = document.getElementById("price");

// Create status message area
const statusEl = document.createElement("p");
statusEl.id = "status";
statusEl.setAttribute("aria-live", "polite");
loginButton.insertAdjacentElement("afterend", statusEl);

// Show messages
function showStatus(message) {
  statusEl.textContent = message;
}

// =====================================
// Initialize Pi SDK
// =====================================

async function initializePi() {
  try {
    if (!window.Pi) {
      throw new Error(
        "Pi SDK not found. Open this app in Pi Browser."
      );
    }

    await window.Pi.init({
      version: "2.0",
      sandbox: true
    });

    piReady = true;

    showStatus("Pi SDK ready. You can sign in.");

  } catch (error) {
    piReady = false;

    showStatus("Pi SDK error: " + error.message);

    console.error("Pi initialization error:", error);
  }
}

// =====================================
// Pi Authentication
// =====================================

loginButton.addEventListener("click", async () => {
  try {
    if (!piReady || !window.Pi) {
      showStatus("Pi SDK is not ready. Please reload.");
      await initializePi();
      return;
    }

    loginButton.disabled = true;
    showStatus("Connecting to Pi...");

    showStatus("Waiting for Pi approval...");

const authPromise = window.Pi.authenticate(
  ["username"],
  function(payment) {
    console.log("Incomplete payment:", payment);
  }
);

const timeoutPromise = new Promise((_, reject) => {
  setTimeout(() => {
    reject(new Error("Pi authentication timed out. Please try again."));
  }, 30000);
});

const auth = await Promise.race([
  authPromise,
  timeoutPromise
]);

    if (!auth || !auth.accessToken || !auth.user) {
      throw new Error("Invalid authentication response.");
    }

    accessToken = auth.accessToken;
    piUser = auth.user;

    loginButton.textContent =
      "Signed in: " + piUser.username;

    showStatus(
      "Welcome to PiMarket Global, " +
      piUser.username + "!"
    );

  } catch (error) {
    console.error("Pi sign-in error:", error);

    showStatus(
      "Sign-in failed: " + error.message
    );

  } finally {
    loginButton.disabled = false;
  }
});

// =====================================
// Load Product Listings
// =====================================

async function loadListings() {
  try {
    listingsEl.textContent = "Loading products...";

    const response = await fetch("/api/listings");

    if (!response.ok) {
      throw new Error("Could not load products.");
    }

    const data = await response.json();

    listingsEl.innerHTML = "";

    if (!Array.isArray(data.listings) ||
        data.listings.length === 0) {

      listingsEl.textContent =
        "No products listed yet.";

      return;
    }

    data.listings.forEach(product => {
      const card = document.createElement("div");

      card.className = "product-card";

      const name = document.createElement("h3");
      name.textContent = product.title;

      const price = document.createElement("p");
      price.textContent = product.price + " Pi";

      const description = document.createElement("p");
      description.textContent =
        product.description || "";

      card.appendChild(name);
      card.appendChild(price);
      card.appendChild(description);

      listingsEl.appendChild(card);
    });

  } catch (error) {
    console.error("Listings error:", error);

    listingsEl.textContent =
      "Unable to load products. Please try again.";
  }
}

// =====================================
// Publish Product
// =====================================

sellButton.addEventListener("click", async () => {
  try {
    if (!piUser || !accessToken) {
      showStatus("Please sign in with Pi first.");
      return;
    }

    const title = titleInput.value.trim();
    const price = Number(priceInput.value);

    if (!title) {
      showStatus("Enter a product name.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showStatus("Enter a valid price.");
      return;
    }

    sellButton.disabled = true;
    showStatus("Publishing your product...");

    const response = await fetch("/api/listings", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + accessToken
      },

      body: JSON.stringify({
        title: title,
        price: price,
        description: ""
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Publishing failed."
      );
    }

    showStatus("Product published successfully!");

    titleInput.value = "";
    priceInput.value = "";

    await loadListings();

  } catch (error) {
    console.error("Publish error:", error);

    showStatus(error.message);

  } finally {
    sellButton.disabled = false;
  }
});

// =====================================
// Start Application
// =====================================

initializePi();
loadListings();
