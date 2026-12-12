import { expect, test } from "vitest";
import { RawData, WebSocket } from "ws";
import type {
  ServerToClientMessages,
  Join,
  SendMessage,
  Messaged,
  Leave,
  Invite,
  InviteAccepted,
  InviteDeclined,
  SocketError,
  Joined,
} from "shared";
import { serverToClientSchema } from "shared";
import { z } from "zod";

type TestCreateChatRoom = {
  name: string;
};
type TestUser = {
  signUpBody: {
    name: string;
    email: string;
    password: string;
  };
  loginBody: {
    email: string;
    password: string;
  };
};

type TestClient = {
  ws: WebSocket;
  inbox: ServerToClientMessages[];
};

type signUpAndLoginReturn = {
  sessionCookie: string;
  userId: string;
};

type TestUserRecord = {
  id: string;
  name: string;
  profilePicture: string | null;
};

let userCounter = 0;

function makeUser(): TestUser {
  userCounter += 1;
  const unique = `${Date.now()}+${userCounter}`;
  const signUpBody = {
    name: `test+${unique}`,
    email: `test+${unique}@email.com`,
    password: `Test+123+!${unique}password`,
  };

  const loginBody = {
    email: signUpBody.email,
    password: signUpBody.password,
  };

  return { signUpBody, loginBody };
}

function makeRoom(name: string): TestCreateChatRoom {
  const room: TestCreateChatRoom = {
    name: name,
  };
  return room;
}
async function signUpAndLogin({ signUpBody, loginBody }: TestUser): Promise<signUpAndLoginReturn> {
  const signupResponse = await fetch("http://localhost:3000/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(signUpBody),
  });

  const signUpData = await signupResponse.json();
  if (!signupResponse.ok) {
    throw new Error(signUpData.error);
  }
  console.log("signed up");
  const loginResponse = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginBody),
  });
  const loginData = await loginResponse.json();
  if (!loginResponse.ok) {
    throw new Error(loginData.error);
  }
  console.log("logged in");

  const setCookie = loginResponse.headers.get("set-cookie") ?? "";
  const sessionCookie = setCookie.split(";")[0].trim();
  console.log("User: ", signUpBody.name, "sessionCookie=", sessionCookie);

  return {
    sessionCookie: sessionCookie,
    userId: signUpData.user.id,
  };
}

async function connect(sessionCookie: string): Promise<TestClient> {
  const ws = new WebSocket("ws://localhost:3000", { headers: { cookie: sessionCookie } });
  const testWS: TestClient = { ws: ws, inbox: [] };
  return new Promise((resolve, reject) => {
    ws.once("open", () => {
      resolve(testWS);
    });
    ws.on("message", (data) => {
      const json = tryJSONParse(data);
      if (json === undefined) {
        console.error("malformed frame from server");
        return;
      }
      const parsed = serverToClientSchema.safeParse(json);
      if (!parsed.success) {
        console.error(z.prettifyError(parsed.error));
        return;
      }
      testWS.inbox.push(parsed.data);
    });
    ws.on("error", (e) => {
      reject(e);
    });
  });
}

async function createChatRoom(sessionCookie: string, roomName: string): Promise<string> {
  const newRoom: TestCreateChatRoom = makeRoom(roomName);
  const response = await fetch("http://localhost:3000/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: sessionCookie },
    body: JSON.stringify(newRoom),
  });

  const responseData = await response.json();
  if (!response.ok) {
    throw new Error(responseData.error);
  }
  console.log("made room");
  return responseData.chatRoom.id;
}

function joinChatRoom(roomId: string, ws: WebSocket) {
  const data: Join = { type: "Join", roomId: roomId };
  ws.send(JSON.stringify(data));
}

function sendMessage(roomId: string, ws: WebSocket, message: string) {
  const data: SendMessage = { type: "Message", roomId: roomId, content: message };
  ws.send(JSON.stringify(data));
}

function leaveRoom(roomId: string, ws: WebSocket) {
  const data: Leave = { type: "Leave", roomId: roomId };
  ws.send(JSON.stringify(data));
}

function tryJSONParse(payload: RawData): unknown {
  try {
    return JSON.parse(payload.toString());
  } catch {
    return undefined;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Resolves with the first frame matching the predicate, or throws on timeout.
// Replaces fixed sleeps: fast when frames arrive fast, reliable when they don't.
async function waitFor(
  inbox: ServerToClientMessages[],
  predicate: (frame: ServerToClientMessages) => boolean,
  timeoutMs = 3000,
): Promise<ServerToClientMessages> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = inbox.find(predicate);
    if (found) return found;
    await sleep(25);
  }
  throw new Error("timed out waiting for frame");
}

async function getAllUsers(sessionCookie: string): Promise<TestUserRecord[]> {
  const response = await fetch("http://localhost:3000/api/users", {
    headers: { cookie: sessionCookie },
  });
  const responseData = await response.json();
  if (!response.ok) {
    throw new Error(responseData.error);
  }
  return responseData.users;
}

async function inviteUser(sessionCookie: string, roomId: string, invitedUserId: string) {
  const response = await fetch("http://localhost:3000/api/invites", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: sessionCookie },
    body: JSON.stringify({ roomId, invitedUserId }),
  });
  const responseData = await response.json();
  return { status: response.status, responseData };
}

type TestInvite = {
  id: string;
  roomId: string;
  invitedUserId: string;
  invitedByUserId: string;
  createdAt: string;
  room: {
    id: string;
    name: string;
    ownerId: string;
    createdAt: string;
  };
};

async function getInvites(sessionCookie: string): Promise<TestInvite[]> {
  const response = await fetch("http://localhost:3000/api/invites", {
    headers: { cookie: sessionCookie },
  });
  const responseData = await response.json();
  if (!response.ok) {
    throw new Error(responseData.error);
  }
  return responseData.invites;
}

async function acceptInvite(sessionCookie: string, inviteId: string) {
  const response = await fetch(`http://localhost:3000/api/invites/${inviteId}/accept`, {
    method: "POST",
    headers: { cookie: sessionCookie },
  });
  const responseData = await response.json();
  return { status: response.status, responseData };
}

async function declineInvite(sessionCookie: string, inviteId: string) {
  const response = await fetch(`http://localhost:3000/api/invites/${inviteId}/decline`, {
    method: "POST",
    headers: { cookie: sessionCookie },
  });
  const responseData = await response.json();
  return { status: response.status, responseData };
}

test("A invites B, B accepts, joins, and both message", async () => {
  const userA = makeUser();
  const userB = makeUser();
  const userC = makeUser();

  const userAInfo = await signUpAndLogin(userA);
  const userBInfo = await signUpAndLogin(userB);
  const userCInfo = await signUpAndLogin(userC);

  const clientA = await connect(userAInfo.sessionCookie);
  const clientB = await connect(userBInfo.sessionCookie);
  const clientC = await connect(userCInfo.sessionCookie);

  const roomId = await createChatRoom(userAInfo.sessionCookie, "InviteRoom");

  // A is a member via room creation, so the gate lets their socket in
  joinChatRoom(roomId, clientA.ws);
  await waitFor(clientA.inbox, (f) => f.type === "Joined" && f.roomId === roomId);

  // picker flow: list users, find B, send their id
  const users = await getAllUsers(userAInfo.sessionCookie);
  const userBRecord = users.find((u) => u.id === userBInfo.userId);
  expect(userBRecord).toBeDefined();

  const invite = await inviteUser(userAInfo.sessionCookie, roomId, userBRecord!.id);
  expect(invite.status).toBe(201);

  const inviteFrame = (await waitFor(clientB.inbox, (f) => f.type === "Invite")) as Invite;
  expect(inviteFrame.roomId).toBe(roomId);
  expect(inviteFrame.invitedByUserId).toBe(userAInfo.userId);
  expect(inviteFrame.inviteId).toBe(invite.responseData.invite.id);

  // unique index: only one pending invite per (room, user)
  const duplicate = await inviteUser(userAInfo.sessionCookie, roomId, userBRecord!.id);
  expect(duplicate.status).toBe(409);

  const invites = await getInvites(userBInfo.sessionCookie);
  expect(invites.some((i) => i.id === inviteFrame.inviteId)).toBe(true);

  const accepted = await acceptInvite(userBInfo.sessionCookie, inviteFrame.inviteId);
  expect(accepted.status).toBe(200);
  expect(accepted.responseData.roomId).toBe(roomId);

  // delete-on-terminal: accepted invites are consumed
  const invitesAfterAccept = await getInvites(userBInfo.sessionCookie);
  expect(invitesAfterAccept.some((i) => i.id === inviteFrame.inviteId)).toBe(false);

  const acceptedFrame = (await waitFor(
    clientA.inbox,
    (f) => f.type === "InviteAccepted",
  )) as InviteAccepted;
  expect(acceptedFrame.roomId).toBe(roomId);
  expect(acceptedFrame.acceptedUserId).toBe(userBInfo.userId);

  // B's Join passes the gate now that the membership row exists
  joinChatRoom(roomId, clientB.ws);
  const bJoined = (await waitFor(
    clientB.inbox,
    (f) => f.type === "Joined" && f.roomId === roomId,
  )) as Joined;
  expect(bJoined.userId).toBe(userBInfo.userId);
  await waitFor(clientA.inbox, (f) => f.type === "Joined" && f.userId === userBInfo.userId);

  sendMessage(roomId, clientA.ws, "Hello UserB");
  sendMessage(roomId, clientB.ws, "Hello UserA");
  const aGot = (await waitFor(
    clientA.inbox,
    (f) => f.type === "Messaged" && f.senderId === userBInfo.userId,
  )) as Messaged;
  expect(aGot.content).toBe("Hello UserA");
  const bGot = (await waitFor(
    clientB.inbox,
    (f) => f.type === "Messaged" && f.senderId === userAInfo.userId,
  )) as Messaged;
  expect(bGot.content).toBe("Hello UserB");

  // gate: an uninvited user cannot enter
  joinChatRoom(roomId, clientC.ws);
  const cError = (await waitFor(clientC.inbox, (f) => f.type === "Error")) as SocketError;
  expect(cError.roomId).toBe(roomId);
  expect(cError.message).toBe("you are not a member of this room");

  clientA.ws.close();
  clientB.ws.close();
  clientC.ws.close();
}, 15000);

test("B declines an invite and the room stays closed to them", async () => {
  const userA = makeUser();
  const userB = makeUser();

  const userAInfo = await signUpAndLogin(userA);
  const userBInfo = await signUpAndLogin(userB);

  const clientA = await connect(userAInfo.sessionCookie);
  const clientB = await connect(userBInfo.sessionCookie);

  const roomId = await createChatRoom(userAInfo.sessionCookie, "DeclineRoom");

  const users = await getAllUsers(userAInfo.sessionCookie);
  const userBRecord = users.find((u) => u.id === userBInfo.userId);
  expect(userBRecord).toBeDefined();

  const invite = await inviteUser(userAInfo.sessionCookie, roomId, userBRecord!.id);
  expect(invite.status).toBe(201);

  const inviteFrame = (await waitFor(clientB.inbox, (f) => f.type === "Invite")) as Invite;
  const declined = await declineInvite(userBInfo.sessionCookie, inviteFrame.inviteId);
  expect(declined.status).toBe(200);

  const declinedFrame = (await waitFor(
    clientA.inbox,
    (f) => f.type === "InviteDeclined",
  )) as InviteDeclined;
  expect(declinedFrame.roomId).toBe(roomId);

  // consumed: off the pending list, and the gate still rejects B
  const invites = await getInvites(userBInfo.sessionCookie);
  expect(invites.some((i) => i.id === inviteFrame.inviteId)).toBe(false);

  joinChatRoom(roomId, clientB.ws);
  const joinError = (await waitFor(clientB.inbox, (f) => f.type === "Error")) as SocketError;
  expect(joinError.roomId).toBe(roomId);
  expect(joinError.message).toBe("you are not a member of this room");

  clientA.ws.close();
  clientB.ws.close();
}, 15000);
