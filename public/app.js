
```javascript
let piUser = null;
let accessToken = null;
let piReady = false;

// Status message
let statusEl = document.getElementById("status");

if (!statusEl) {
  statusEl = document.createElement("p");
  statusEl.id = "status";
  document.querySelector("header").appendChild(statusEl);
}

const listingsEl = document.getElementById("listings");
const loginButton = document.getElementById("login");
const sellButton = document.getElementById("sell");

// Initialize Pi SDK
async function initializePi() {
  try {
    if (!window.Pi) {
      throw new Error("Pi SDK not available. Open Pi Browser.");
    }

    await window.Pi.init({
      version: "2.0",
      sandbox: true
    });

    piReady = true;
    statusEl.textContent = "Pi SDK is ready.";
  } catch (error) {
    piReady = false;
    statusEl.textContent = "Pi SDK error: " + error.message;
    console.error(error);
  }
}

// Load listings
async function loadListings() {
  try {
    const res = await fetch("/api/listings");
    if (!res.ok) throw new Error("Could not load listings.");

    const data = await res.json();
    listingsEl.innerHTML = "";

    if (!data.listings || data.listings.length === 0) {
      listingsEl.textContent = "No products listed yet.";
      return;
    }

    data.listings.forEach(item => {
      const row = document.createElement("div");
      row.className = "product";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const price = document.createElement("strong");
      price.textContent = item.price + " Pi";

      const desc = document.createElement("p");
      desc.textContent = item.description || "";

      row.append(title, price, desc);
      listingsEl.appendChild(row);
    });

  } catch (error) {
    listingsEl.textContent = "Could not load listings.";
  }
}

// Pi Sign-In
loginButton.addEventListener("click", async () => {
  if (!piReady || !window.Pi) {
    statusEl.textContent = "Pi SDK is not ready. Reload the page.";
    return;
  }

  try {
    statusEl.textContent = "Connecting to Pi...";

    const auth = await window.Pi.authenticate(
      ["username"],
      function(payment) {
        console.log("Incomplete payment:", payment.identifier);
      }
    );

    accessToken = auth.accessToken;
    piUser = auth.user;

    loginButton.textContent = "Signed in: " + piUser.username;
    statusEl.textContent = "Welcome " + piUser.username + "!";

  } catch (error) {
    statusEl.textContent = "Pi sign-in failed: " + error.message;
  }
});

// Publish product
sellButton.addEventListener("click", async () => {
  if (!accessToken) {
    statusEl.textContent = "Please sign in with Pi first.";
    return;
  }

  const title = document.getElementById("title").value.trim();
  const price = Number(document.getElementById("price").value);

  if (!title || !Number.isFinite(price) || price <= 0) {
    statusEl.textContent = "Enter a product name and valid Pi price.";
    return;
  }

  try {
    statusEl.textContent = "Publishing product...";

    const res = await fetch("/api/listings", {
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

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Could not publish product.");
    }

    document.getElementById("title").value = "";
    document.getElementById("price").value = "";

    statusEl.textContent = "Product published successfully!";
    await loadListings();

  } catch (error) {
    statusEl.textContent = error.message;
  }
});

// Start app
initializePi();
loadListings();
```
