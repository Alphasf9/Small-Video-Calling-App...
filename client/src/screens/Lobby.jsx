import React, { useState } from 'react';
import { useCallback } from 'react';
import { useSocket } from '../context/SocketProvider';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Lobby = () => {

    const [email, setEmail] = useState('');
    const [room, setRoom] = useState('');
    const socket = useSocket();
    const navigate = useNavigate();



    const handleSubmitForm = useCallback((e) => {
        e.preventDefault();
        socket.emit("room:join", {
            email,
            room
        });
        navigate(`/room/${room}`)
    }, [email, room, socket, navigate])


    const handleJoinRoom = useCallback((data) => {
        const { email, room } = data;
        console.log(`user joined ${email} ${room}`);
        setEmail(email);
        setRoom(room);
    }, [])



    useEffect(() => {
        socket.on('room:join', handleJoinRoom);
        return () => {
            socket.off('room:join', handleJoinRoom);
        }
    }, [socket, handleJoinRoom])

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">
                <h1 className="text-2xl font-bold text-center mb-6 text-gray-800">
                    Join a Video Call
                </h1>

                <form className="space-y-4" onSubmit={handleSubmitForm}>
                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-gray-600 mb-1"
                        >
                            Email ID
                        </label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="room"
                            className="block text-sm font-medium text-gray-600 mb-1"
                        >
                            Room Number
                        </label>
                        <input
                            type="text"
                            id="room"
                            name="room"
                            value={room}
                            onChange={(e) => setRoom(e.target.value)}
                            placeholder="Enter room number"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-all duration-200"
                    >
                        Join Room
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Lobby;
