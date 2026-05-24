import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

const channels = ["general", "frontend", "backend", "random"];

function Chat() {
  const [currentChannel, setCurrentChannel] = useState("general");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const username = localStorage.getItem("username") || "User";

  useEffect(() => {
    socket.emit("join_channel", currentChannel);
    socket.emit("get_messages", currentChannel);

    socket.on("load_messages", (oldMessages) => {
      setMessages(oldMessages);
    });

    socket.on("receive_message", (message) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      socket.off("load_messages");
      socket.off("receive_message");
    };
  }, [currentChannel]);

  const sendMessage = (e) => {
    e.preventDefault();

    if (!text.trim()) return;

    socket.emit("send_message", {
      username,
      text,
      channel: currentChannel,
    });

    setText("");
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    window.location.href = "/login";
  };

  return (
    <div className="chat-page">
      <aside className="sidebar">
        <h2>Discord Clone</h2>

        <div className="channels">
          {channels.map((channel) => (
            <button
              key={channel}
              className={currentChannel === channel ? "active" : ""}
              onClick={() => setCurrentChannel(channel)}
            >
              # {channel}
            </button>
          ))}
        </div>

        <div className="user-box">
          <span>{username}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="chat-main">
        <header className="chat-header">
          <h3># {currentChannel}</h3>
          <p>Real-time chat channel</p>
        </header>

        <section className="messages">
          {messages.map((message) => (
              <div className="message" key={message._id || `${message.username}-${message.text}-${message.createdAt}`}>              <strong>{message.username}</strong>
              <p>{message.text}</p>
            </div>
          ))}
        </section>

        <form className="message-form" onSubmit={sendMessage}>
          <input
            type="text"
            placeholder={`Message #${currentChannel}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit">Send</button>
        </form>
      </main>
    </div>
  );
}

export default Chat;