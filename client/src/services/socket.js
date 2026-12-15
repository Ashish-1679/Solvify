import { io } from "socket.io-client";
import.meta.env.VITE_SOCKET_URL ||
"http://localhost:5000"
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ||
"http://localhost:5000";
let socket = null;
const connectSocket = () =>{
    const token = localStorage.getItem("token");
    if(!token){
        throw new Error("Aunthentication token not found");
    }
        console.log("Token being sent:", Boolean(token));

    socket = io(SOCKET_URL,{
      auth:{  token:token
      }
    });
    return socket;
};
const disconnectSocket = () =>{
    if(socket){
        socket.disconnect();
        socket = null;
    }
};
export {connectSocket,disconnectSocket};