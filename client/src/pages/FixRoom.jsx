import { useEffect,useState,useRef } from "react";
import { useParams } from "react-router-dom";
import { connectSocket, disconnectSocket } from "../services/socket";
import api from "../services/api";

function FixRoom() {
const socketRef = useRef(null);
const userId = localStorage.getItem("userId");
const [problem, setProblem] = useState(null);
    const { id } = useParams();
const [messages,setMessages] = useState([]);
const [newMessage,setNewMessage] = useState("");
    useEffect(() => {
        const socket = connectSocket();
socketRef.current = socket;
        socket.on("connect", () => {
            console.log("Connected:", socket.id);

            socket.emit("joinRoom", id);
        });
        socket.on("connect_error", (err) => {
    console.log("Connection error:", err.message);
});

        socket.on("RoomJoined", (data) => {
            console.log("Room joined:", data);
        });

        socket.on("errorMessage", (message) => {
            console.log("Socket error:", message);
        });
        socket.on("newMessage", (newMessage) => {
    setMessages((prevMessages) => [...prevMessages, newMessage]);
});

        return () => {
            socket.off("connect");
            socket.off("RoomJoined");
            socket.off("errorMessage");
            socket.off("newMessage");
            socketRef.current = null;
            disconnectSocket();
        };

    }, [id]);
    useEffect(()=>{
        const  fetchMessages = async ()=>{
    try{    const response  = await api.get(`/chat/${id}/messages`);
    await api.patch(`/chat/${id}/read`);
   setMessages(response.data.messages);
   console.log(response.data.messages);
        }
        catch(err){
            console.log(err.message);
        }
};
    fetchMessages();
},[id]);
useEffect(() => {
    const fetchProblem = async () => {
        try {
            const response = await api.get(`/problems/${id}`);
            setProblem(response.data.problem);
            console.log("Problem:", response.data.problem);
console.log("Asker ID:", response.data.problem.askerId);
console.log("Logged-in User ID:", localStorage.getItem("userId"));
console.log("Status:", response.data.problem.status);
        }
        catch(err) {
            console.log(err.message);
        }
    };

    fetchProblem();
}, [id]);
const handleSendMessage = () =>{
    if(!newMessage.trim()) return;
    socketRef.current.emit("sendMessage",{
        problemId : id,
        content : newMessage
    });
    setNewMessage("");
};
const handleResolve = async ()=>{
    try{
        const response =  await api.patch(`/problems/${id}/resolve`);
        console.log(response.data);
    }
    catch(err){
        console.log(ErrorMessage)
    }
};
   return (
    <>
        <div>
            <h1>Fix Room</h1>
            <p>Problem ID: {id}</p>
        </div>

        {messages.map((message) => (
            <div key={message._id}>
                <p>{message.senderId}</p>
                <p>{message.content}</p>
            </div>
        ))}
        <div>
    <input
        type="text"
        value={newMessage}
        onChange={(e) => setNewMessage(e.target.value)}
        placeholder="Type your message..."
    />

    <button onClick={handleSendMessage}>
        Send
    </button>
    {problem && problem.askerId === userId && problem.status === "IN_PROGRESS" && (
    <button onClick={handleResolve}>
        Resolve Problem
    </button>
)}
</div>
    </>
);
}

export default FixRoom;