import { expect, test } from "vitest";
import { RawData, WebSocket } from "ws";
import type { ServerToClientMessages, Join, SendMessage, Messaged, Leave } from "shared";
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

function makeUser(): TestUser {
  const signUpBody = {
    name: `test+${Date.now()}`,
    email: `test+${Date.now()}@email.com`,
    password: `Test+123+!${Date.now()}password`,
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

test("two clients join, message, and leave a room", async () => {
  const userA = makeUser();
  await sleep(1000);
  const userB = makeUser();

  const userAInfo: signUpAndLoginReturn = await signUpAndLogin(userA);
  const userBInfo: signUpAndLoginReturn = await signUpAndLogin(userB);

  const testClientA: TestClient = await connect(userAInfo.sessionCookie);
  const testClientB: TestClient = await connect(userBInfo.sessionCookie);

  const userAChatRoomId = await createChatRoom(userAInfo.sessionCookie, "UserAChatRoom");

  joinChatRoom(userAChatRoomId, testClientA.ws);
  await sleep(100);
  joinChatRoom(userAChatRoomId, testClientB.ws);
  await sleep(100);

  sendMessage(userAChatRoomId, testClientA.ws, "Hello UserB");
  await sleep(100);
  sendMessage(userAChatRoomId, testClientB.ws, "Hello UserA");
  await sleep(100);

  leaveRoom(userAChatRoomId, testClientB.ws);

  const aMessaged = testClientA.inbox.filter((m): m is Messaged => m.type === "Messaged");
  const bMessaged = testClientB.inbox.filter((m): m is Messaged => m.type === "Messaged");

  await sleep(100);

  expect(testClientA.inbox.length).toBe(5);
  expect(testClientB.inbox.length).toBe(4);

  expect(aMessaged[0].senderId).toBe(userAInfo.userId);
  expect(aMessaged[0].content).toBe("Hello UserB");

  expect(aMessaged[1].senderId).toBe(userBInfo.userId);
  expect(aMessaged[1].content).toBe("Hello UserA");

  expect(bMessaged[0].senderId).toBe(userAInfo.userId);
  expect(bMessaged[0].content).toBe("Hello UserB");

  expect(bMessaged[1].senderId).toBe(userBInfo.userId);
  expect(bMessaged[1].content).toBe("Hello UserA");

  testClientA.ws.close();
  testClientB.ws.close();
}, 15000);
