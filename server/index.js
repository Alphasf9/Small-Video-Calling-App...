import { Server } from "socket.io";


const io = new Server(8000, {
    cors: {
        origin: '*'
    }
});

const emailToSocketIdMap = new Map();
const socketIdToEmailMap = new Map();


io.on('connection', socket => {
    console.log(`user connected ${socket.id}`);

    socket.on('room:join', (data) => {
        const { email, room } = data;
        emailToSocketIdMap.set(email, socket.id);
        socketIdToEmailMap.set(socket.id, email);
        socket.join(room);
        io.to(room).emit('user:joined', { email, id: socket.id });
        io.to(socket.id).emit('room:join', data);
    });

    //STEP-4 First reciver offer from "FROM" and then sending vio event name
    //"INCOMING:CALL" to "TO" with offer
    socket.on('user:call', ({ to, offer }) => {
        io.to(to).emit('incoming:call', { from: socket.id, offer });
    });


    //STEP-11 Reciver answer from "FROM" and then sending vio event name [STEP 10 BASICALLY WE ARE ACCEPTING ANSWER FROM THE OTHER USER ,WE GET FROM STEP 9]
    //"call:accepted" to "TO" with answer

    socket.on("call:accepted", ({ to, answer }) => {
        io.to(to).emit("call:accepted", { from: socket.id, answer })
    });


    //STEP-19 Handle negotiation message 

    socket.on("Negotiation needed", ({ to, offer }) => {
        io.to(to).emit("peer:negotiate:needed", { from: socket.id, offer })
    });

    //STEP-22 Handle negotiation final message 
    socket.on('peer:negotiation:accepted', ({ to, answer }) => {
        io.to(to).emit("peer:negotiation:final", { from: socket.id, answer })
    })
});