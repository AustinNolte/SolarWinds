import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, errorMessage } from "../../api";
import type { Room } from "../../types/api";

export default function RoomList() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ rooms: Room[] }>("/api/rooms")
      .then((data) => setRooms(data.rooms))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const createRoom = async (event: React.SubmitEvent) => {
    event.preventDefault();
    setError(null);
    try {
      const data = await api<{ chatRoom: Room }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      navigate(`/rooms/${data.chatRoom.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section>
      <h2>Your rooms</h2>
      {rooms.length === 0 && <p>You are not in any rooms yet.</p>}
      <ul>
        {rooms.map((room) => (
          <li key={room.id}>
            <Link to={`/rooms/${room.id}`}>{room.name}</Link>
          </li>
        ))}
      </ul>

      <form onSubmit={createRoom}>
        <input
          type="text"
          placeholder="New room name"
          maxLength={24}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit">Create room</button>
      </form>
      {error && <p>{error}</p>}
    </section>
  );
}
