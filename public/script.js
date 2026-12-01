
const hotelList = document.getElementById("hotelList");
const bookingList = document.getElementById("bookingList");
const modal = document.getElementById("bookingModal");

let hotels = [];
let selectedHotel = null;

// Hotel images
const hotelImages = {
    1: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700",
    2: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=700",
    3: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=700"
};

// Load hotels from backend
async function loadHotels() {
    try {
        const response = await fetch("/api/hotels");

        if (!response.ok) {
            throw new Error("Unable to load hotels");
        }

        hotels = await response.json();
        displayHotels(hotels);

    } catch (error) {
        hotelList.innerHTML =
            "<p>Could not load hotels. Please check your server.</p>";
    }
}

// Display hotel cards
function displayHotels(data) {
    if (data.length === 0) {
        hotelList.innerHTML =
            "<p>No hotels found in this location.</p>";
        return;
    }

    hotelList.innerHTML = data.map(hotel => `
        <article class="hotel-card">

            <img
                src="${hotelImages[hotel.id] || hotelImages[1]}"
                alt="${hotel.name}"
            >

            <div class="hotel-info">
                <h3>${hotel.name}</h3>

                <p>📍 ${hotel.location}</p>
                <p>⭐ ${hotel.rating} / 5</p>
                <p>${hotel.rooms} rooms available</p>

                <div class="hotel-bottom">
                    <span class="price">
                        ₹${hotel.price.toLocaleString("en-IN")}
                        <small>/night</small>
                    </span>

                    <button
                        class="primary-btn"
                        onclick="openBooking(${hotel.id})"
                    >
                        Reserve
                    </button>
                </div>
            </div>

        </article>
    `).join("");
}

// Search hotels
document.getElementById("searchBtn").addEventListener("click", () => {

    const location = document
        .getElementById("location")
        .value.trim().toLowerCase();

    const checkIn = document.getElementById("checkIn").value;
    const checkOut = document.getElementById("checkOut").value;

    if (checkIn && checkOut && checkOut <= checkIn) {
        alert("Check-out must be after check-in.");
        return;
    }

    const filteredHotels = hotels.filter(hotel =>
        hotel.location.toLowerCase().includes(location)
    );

    displayHotels(filteredHotels);

    document.getElementById("hotels").scrollIntoView({
        behavior: "smooth"
    });
});

// Open reservation form
function openBooking(id) {

    selectedHotel = hotels.find(hotel => hotel.id === id);

    if (!selectedHotel) return;

    document.getElementById("selectedHotel").textContent =
        `${selectedHotel.name} - ₹${selectedHotel.price} per night`;

    document.getElementById("bookingCheckIn").value =
        document.getElementById("checkIn").value;

    document.getElementById("bookingCheckOut").value =
        document.getElementById("checkOut").value;

    document.getElementById("bookingGuests").value =
        document.getElementById("guests").value || 2;

    document.getElementById("bookingMessage").textContent = "";

    modal.style.display = "flex";
}

// Close reservation form
document.getElementById("closeModal").addEventListener("click", () => {
    modal.style.display = "none";
});

modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.style.display = "none";
    }
});

// Confirm reservation
document.getElementById("bookingForm").addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedHotel) return;

    const guest = document.getElementById("guestName").value.trim();
    const checkIn = document.getElementById("bookingCheckIn").value;
    const checkOut = document.getElementById("bookingCheckOut").value;
    const guests = Number(document.getElementById("bookingGuests").value);

    if (checkIn < new Date().toISOString().split("T")[0]) {
        alert("Check-in date cannot be in the past.");
        return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
        alert("Please select valid check-in and check-out dates.");
        return;
    }

    if (!guest || !Number.isInteger(guests) || guests < 1) {
        alert("Please enter valid guest details.");
        return;
    }

    const button = event.target.querySelector("button[type='submit']");

    button.disabled = true;
    button.textContent = "Processing...";

    try {

        const response = await fetch("/api/bookings", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                guest,
                hotel: selectedHotel.name,
                checkIn,
                checkOut,
                guests
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Booking failed");
        }

        document.getElementById("bookingMessage").textContent =
            `✓ Reservation successful! Booking ID: ${result.booking.id}`;

        event.target.reset();

        await loadBookings();

        setTimeout(() => {
            modal.style.display = "none";
        }, 1800);

    } catch (error) {

        document.getElementById("bookingMessage").textContent =
            error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Confirm Reservation";
    }
});

// Load booking history
async function loadBookings() {

    try {

        const response = await fetch("/api/bookings");

        if (!response.ok) {
            throw new Error("Unable to load bookings");
        }

        const bookings = await response.json();

        if (bookings.length === 0) {
            bookingList.innerHTML =
                "<p>No reservations yet. Book your first stay!</p>";
            return;
        }

        bookingList.innerHTML = bookings.map(booking => `
            <div class="booking-item">

                <h3>${booking.hotel}</h3>

                <p>Guest: ${booking.guest}</p>
                <p>Check-in: ${booking.checkIn}</p>
                <p>Check-out: ${booking.checkOut}</p>
                <p>Guests: ${booking.guests}</p>
                <p>Booking ID: ${booking.id}</p>

            </div>
        `).join("");

    } catch (error) {

        bookingList.innerHTML =
            "<p>Unable to load reservations.</p>";
    }
}

// Ollama AI assistant
document.getElementById("assistantBtn").addEventListener("click", async () => {

    const message = prompt(
        "Welcome to StayWise AI!\n\nAsk me about hotels, travel or reservations:"
    );

    if (!message || !message.trim()) return;

    try {

        const button = document.getElementById("assistantBtn");

        button.disabled = true;
        button.textContent = "AI is thinking...";

        const response = await fetch("/api/assistant", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message.trim()
            })
        });

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
            throw new Error(
                `AI endpoint returned HTTP ${response.status} with a non-JSON response. Restart the current server from the project root.`
            );
        }

        let data;
        try {
            data = await response.json();
        } catch {
            throw new Error("The server returned invalid JSON.");
        }

        if (!response.ok) {
            throw new Error(
                data.error || data.message || `AI request failed (HTTP ${response.status}).`
            );
        }

        if (typeof data.reply !== "string" || !data.reply.trim()) {
            throw new Error("The AI server returned an empty response.");
        }

        alert("StayWise AI Assistant:\n\n" + data.reply);

    } catch (error) {

        alert("AI Error: " + error.message);

    } finally {

        const button = document.getElementById("assistantBtn");

        button.disabled = false;
        button.textContent = "Meet your AI assistant ✦";
    }
});

// Initial application loading
loadHotels();
loadBookings();
