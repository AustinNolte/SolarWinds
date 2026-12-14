import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, errorMessage } from "../../api";
import type { Room } from "../../types/api";
import { TermButton, TermInput } from "../ui/terminal";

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
    <section className="p-4">
      <h2 className="text-phosphor">$ rooms</h2>
      {rooms.length === 0 ? (
        <p className="text-dim"># you are not in any rooms yet</p>
      ) : (
        <ul className="mt-2">
          {rooms.map((room) => (
            <li key={room.id}>
              <Link to={`/rooms/${room.id}`} className="text-ink hover:text-phosphor">
                #{room.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={createRoom} className="mt-4 flex items-center gap-2">
        <span className="text-phosphor">$ mkdir</span>
        <TermInput
          placeholder="new room name"
          maxLength={24}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="w-48"
        />
        <TermButton type="submit">create</TermButton>
      </form>
      {error && <p className="mt-2 text-alert">! {error}</p>}
    </section>
  );
}
