export interface Room {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  profilePicture: string | null;
}

export interface PendingInvite {
  id: string;
  roomId: string;
  invitedByUserId: string;
  room: Room;
}
