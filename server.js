
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Hotel data
const hotels = [
    {
        id: 1,
        name: "Grand Palace Hotel",
        location: "Chennai",
        price: 3500,
        rating: 4.8,
        rooms: 5
    },
    {
        id: 2,
        name: "Ocean View Resort",
        location: "Pondicherry",
        price: 4200,
        rating: 4.6,
        rooms: 3
    },
    {
        id: 3,
        name: "Green Valley Stay",
        location: "Ooty",
        price: 2800,
        rating: 4.5,
        rooms: 4
    }
];

let bookings = [];

// Get hotels
app.get("/api/hotels", (req, res) => {
    res.json(hotels);
});

// Create reservation
app.post("/api/bookings", (req, res) => {
    const { guest, hotel, checkIn, checkOut, guests } = req.body;

    if (!guest || !hotel || !checkIn || !checkOut || !guests) {
        return res.status(400).json({
            message: "Please provide all booking details."
        });
    }

    const booking = {
        id: Date.now(),
        guest,
        hotel,
        checkIn,
        checkOut,
        guests
    };

    bookings.push(booking);

    res.status(201).json({
        message: "Reservation created successfully!",
        booking
    });
});

// Get reservations
app.get("/api/bookings", (req, res) => {
    res.json(bookings);
});

// AI Assistant connected to Ollama
app.post("/api/assistant", async (req, res) => {
    try {
        const message = req.body && req.body.message;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Please enter a question."
            });
        }

        const hotelContext = hotels
            .map(hotel =>
                `- ${hotel.name}, ${hotel.location}: ₹${hotel.price}/night, rating ${hotel.rating}/5, ${hotel.rooms} listed rooms`
            )
            .join("\n");

        const response = await fetch(
            "http://127.0.0.1:11434/api/generate",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "qwen2.5-coder:1.5b",
                    prompt: `You are StayWise AI, a helpful hotel reservation assistant.
Use only the StayWise hotel information below when discussing StayWise properties.
Do not invent hotel names, amenities, availability, or prices. The listed room counts and prices are sample data, not real-time confirmations. If the information does not answer the question, say so.

StayWise hotels:
${hotelContext}

User question: ${message.trim()}`,
                    stream: false
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Ollama returned HTTP ${response.status}.`);
        }

        const data = await response.json();

        if (typeof data.response !== "string" || !data.response.trim()) {
            throw new Error("Ollama returned an empty response.");
        }

        res.json({
            reply: data.response
        });

    } catch (error) {
        console.error("AI assistant error:", error);

        res.status(502).json({
            error: "Unable to get a response from Ollama. Check that it is running and qwen2.5-coder:1.5b is installed."
        });
    }
});

// Unknown API routes return JSON
app.use("/api", (req, res) => {
    res.status(404).json({
        error: "API endpoint not found."
    });
});

app.use((error, req, res, next) => {
    console.error("Request error:", error);

    if (res.headersSent) {
        return next(error);
    }

    const status = Number.isInteger(error.status) &&
        error.status >= 400 &&
        error.status < 600
        ? error.status
        : 500;

    res.status(status).json({
        error: status === 400
            ? "Request body must contain valid JSON."
            : "Internal server error."
    });
});

app.listen(PORT, () => {
    console.log(`StayWise AI running at http://localhost:${PORT}`);
});
