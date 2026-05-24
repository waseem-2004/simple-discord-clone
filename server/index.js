const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const dns = require("dns");
const { Server } = require("socket.io");

const authRoutes = require("./routes/authRoutes");
const Message = require("./models/Message");

dotenv.config();

// Helps fix MongoDB Atlas DNS issues on some networks
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.get("/", (req, res) => {
  res.send("Discord Clone API is running");
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join_channel", (channel) => {
    socket.join(channel);
    console.log(`User joined channel: ${channel}`);
  });

  socket.on("get_messages", async (channel) => {
    try {
      const messages = await Message.find({ channel }).sort({ createdAt: 1 });
      socket.emit("load_messages", messages);
    } catch (error) {
      console.log("Load messages error:", error.message);
    }
  });

  socket.on("send_message", async (data) => {
    try {
      const message = await Message.create({
        username: data.username,
        text: data.text,
        channel: data.channel,
      });

      io.to(data.channel).emit("receive_message", message);
    } catch (error) {
      console.log("Message error:", error.message);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");

    server.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.log("MongoDB connection error:", err.message);
  });