const listingsBox = document.getElementById("listings");
const loginButton = document.getElementById("login");
const sellButton = document.getElementById("sell");

let accessToken = null;
let piUser = null;
let piReady = false;

// Initialize Pi SDK
async function initializePi() {
  try {
    if (!window.Pi) {
      throw new Error("Pi SDK not available. Open the app in Pi Browser.");
    }

    await window.Pi.init({
      version: "2.0",
      sandbox: true
    });

    piReady = true;
  } catch (error) {
    console.error(error);
  }
}

// Load products
async function loadListings() {
  try {
    const response = await fetch("/api/listings");
    const data = await response.json();

    listingsBox.innerHTML = "";

    if (!data.listings || data.listings.length === 0) {
      listingsBox.textContent = "No products listed yet.";
      return;
    }

    data.listings.forEach(item => {
      const card = document.createElement("div");
      card.className = "product";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const price = document.createElement("strong");
      price.textContent = item.price + " Pi";

      card.appendChild(title);
      card.appendChild(price);
      listingsBox.appendChild(card);
    });
  } catch (error) {
    listingsBox.textContent = "Could not load products.";
  }
}

// Pi Sign-In
loginButton.addEventListener("click", async () => {
  try {
    if (!piReady) {
      alert("Pi SDK is not ready. Please reload the page in Pi Browser.");
      return;
    }

    const result = await window.Pi.authenticate(
      ["username"],
      function(payment) {
        console.log("Incomplete payment found:", payment.identifier);
      }
    );

    accessToken = result.accessToken;
    piUser = result.user;

    loginButton.textContent = "Signed in: " + piUser.username;

    alert("Welcome " + piUser.username + "!");

  } catch (error) {
    alert("Sign-in failed: " + error.message);
  }
});

// Publish product
sellButton.addEventListener("click", async () => {
  if (!accessToken) {
    alert("Please sign in with Pi first.");
    return;
  }

  const title = document.getElementById("title").value.trim();
  const price = Number(document.getElementById("price").value);

  if (!title || !Number.isFinite(price) || price <= 0) {
    alert("Enter a product name and a valid Pi price.");
    return;
  }

  try {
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

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not publish product.");
    }

    alert("Product published successfully!");
    document.getElementById("title").value = "";
    document.getElementById("price").value = "";

    loadListings();

  } catch (error) {
    alert(error.message);
  }
});

initializePi().then(() => {
  if (piReady) {
    loginButton.textContent = "Sign in with Pi";
    console.log("Pi SDK initialized successfully");
  } else {
    loginButton.textContent = "Pi SDK not ready";
    alert("Pi SDK initialization failed. Check Pi Browser and app settings.");
  }
});

loadListings();
