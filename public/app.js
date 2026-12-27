const listingsBox = document.getElementById("listings");
const loginButton = document.getElementById("login");
const sellButton = document.getElementById("sell");

// Load products from the API
async function loadListings() {
  try {
    const response = await fetch("/api/listings");
    const data = await response.json();

    listingsBox.innerHTML = "";

    if (!data.listings || data.listings.length === 0) {
      listingsBox.textContent = "No products listed yet. Be the first to sell!";
      return;
    }

    data.listings.forEach(item => {
      const card = document.createElement("div");
      card.className = "product";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const price = document.createElement("strong");
      price.textContent = `${item.price} Pi`;

      card.appendChild(title);
      card.appendChild(price);
      listingsBox.appendChild(card);
    });
  } catch (error) {
    listingsBox.textContent = "Could not load products. Please try again.";
  }
}

// Temporary sign-in message
loginButton.addEventListener("click", () => {
  alert("Pi Sign-In connection is the next step.");
});

// Temporary publishing message
sellButton.addEventListener("click", () => {
  alert("Publishing will be enabled after Pi Sign-In is connected.");
});

loadListings();
