import React, { useEffect, useCallback, useState } from 'react';
import { useSocket } from '../context/SocketProvider';
import peer from '../service/peer.js';

const Room = () => {
    const socket = useSocket();
    const [remoteSocketId, setRemoteSocketId] = useState(null);
    const [myStream, setMyStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [tracksSent, setTracksSent] = useState(false); // ✅ NEW: prevent duplicate addTrack calls

    const handleUserJoined = useCallback(({ email, id }) => {
        console.log(`${email} joined the room ${id}`);
        setRemoteSocketId(id);
    }, []);

    const handleCallUser = useCallback(async () => {
        try {
            //STEP-1: Accessing Media Devices
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            });

            //STEP-3: Creating Offer and sending via socket.
            const offer = await peer.getOffer(); // Offer created and set to local description...
            socket.emit('user:call', { to: remoteSocketId, offer });

            setMyStream(stream);
        } catch (error) {
            console.error('Error accessing media devices:', error);
        }
    }, [remoteSocketId, socket]);


    //STEP-6
    const handleIncomingCall = useCallback(async ({ from, offer }) => {
        //STEP-10: Setting Remote Description on Peer.
        setRemoteSocketId(from);

        //STEP-8 On the user media also.
        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        });
        setMyStream(stream);
        console.log(`Incoming call from ${from} and offer created ${JSON.stringify(offer)}`);

        //STEP-7 Accepting Incoming Call
        const answer = await peer.getAnswer(offer);

        //STEP-9 Sending Answer back to caller.
        socket.emit('call:accepted', {
            to: from,
            answer
        });
    }, [socket]);


    const sendStreams = useCallback(() => {
        if (!myStream || tracksSent) return; // ✅ prevent adding the same tracks twice
        for (const track of myStream.getTracks()) {
            console.log(' Adding track...', myStream.getTracks())
            peer.peer.addTrack(track, myStream);
        };
        setTracksSent(true); // ✅ mark as sent
    }, [myStream, tracksSent]);


    //STEP-13 Handing the incoming call
    const handleCallAccepted = useCallback(({ from, answer }) => {
        //step-14 setting local description on peer
        peer.setLocalDescription(answer);
        console.log(`Call accepted by ${from} and answer received ${JSON.stringify(answer)}`);
        //Step-15 Adding tracks to peer
        sendStreams();
    }, [sendStreams]);

    // STEP-18 Negotiation Needed function
    const handleNegotiationNeeded = useCallback(async () => {
        const offer = await peer.getOffer();
        console.log("Negotiation needed", JSON.stringify(offer));
        socket.emit('negotiation:needed', {
            to: remoteSocketId,
            offer
        });
    }, [remoteSocketId, socket]);


    //STEP-17 Negotiation Needed Event Listener
    useEffect(() => {
        peer.peer.addEventListener('negotiationneeded', handleNegotiationNeeded);
        return () => {
            peer.peer.removeEventListener('negotiationneeded', handleNegotiationNeeded);
        };
    });


    //STEP-21 Handling negotiation needed event listener from backend
    const handleNegotiationIncoming = useCallback(async ({ from, offer }) => {
        console.log("Negotiation incoming", JSON.stringify(offer));
        const answer = await peer.getAnswer(offer);
        socket.emit('peer:negotiation:accepted', {
            to: from,
            answer
        });
    }, [socket]);

    //STEP-24 HANDLING FINAL NEGOTIATION ACCEPTED EVENT LISTENER FROM BACKEND
    const handleNegotiationFinal = useCallback(async ({ answer }) => {
        console.log("Negotiation final", JSON.stringify(answer));
        await peer.setLocalDescription(answer);
    }, []);


    useEffect(() => {
        //Step-16
        peer.peer.addEventListener('track', async (ev) => {
            const remoteStream = ev.streams[0];
            console.log("Got TRACKS!!!", remoteStream);
            setRemoteStream(remoteStream);
        });
    }, []);


    useEffect(() => {
        socket.on('user:joined', handleUserJoined);
        //STEP-5
        socket.on('incoming:call', handleIncomingCall);
        //STEP-12 Handing the incoming call
        socket.on('call:accepted', handleCallAccepted);
        //STEP-20 Handling negotiation needed event listener from backend
        socket.on('peer:negotiate:needed', handleNegotiationIncoming);
        //STEP-23 HANDLING FINAL NEGOTIATION ACCEPTED EVENT LISTENER FROM BACKEND
        socket.on('peer:negotiation:final', handleNegotiationFinal);

        return () => {
            socket.off('user:joined', handleUserJoined);
            socket.off('incoming:call', handleIncomingCall);
            socket.off('call:accepted', handleCallAccepted);
            socket.off('peer:negotiate:needed', handleNegotiationIncoming);
            socket.off('peer:negotiation:final', handleNegotiationFinal);
        };
    }, [socket, handleUserJoined, handleIncomingCall, handleCallAccepted, handleNegotiationIncoming, handleNegotiationFinal]);


    return (
        <div className="flex flex-col items-center gap-6 p-6 bg-gray-100 min-h-screen">
            <h1 className="text-3xl font-bold text-gray-800">Room</h1>
            <h4 className="text-lg text-gray-600">
                {remoteSocketId ? '✅ Connected to a user' : '❌ No one connected yet'}
            </h4>

            {
                myStream && <button onClick={sendStreams}> Send Stream </button>
            }

            {remoteSocketId && (
                <button
                    onClick={handleCallUser}
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg shadow hover:bg-blue-600 transition"
                >
                    Call
                </button>
            )}

            {myStream && (
                <div className="mt-4">
                    <video
                        playsInline
                        muted
                        autoPlay
                        ref={(videoEl) => {
                            if (videoEl) videoEl.srcObject = myStream;
                        }}
                        className="rounded-lg border border-gray-300 shadow-md w-[500px] h-[300px] bg-black"
                    />
                </div>
            )}

            {remoteStream && (
                <div className="mt-10">
                    <video
                        playsInline
                        autoPlay
                        ref={(videoEl) => {
                            if (videoEl && remoteStream) {
                                videoEl.srcObject = remoteStream;
                            }
                        }}
                        className="rounded-lg border border-gray-300 shadow-md w-[500px] h-[300px] bg-black"
                    />
                </div>
            )}
        </div>
    );
};

export default Room;
