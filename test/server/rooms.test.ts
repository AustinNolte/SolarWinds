import { expect, test } from "vitest";
import { randomUUID } from "node:crypto";

const BASE = "http://localhost:3000";

async function signUpAndLogin(tag: string): Promise<{ cookie: string; userId: string }> {
  const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const body = {
    name: `${tag}${unique}`,
    email: `${tag}+${unique}@email.com`,
    password: `Test+123+!${unique}password`,
  };
  const signup = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const signupData = await signup.json();
  if (!signup.ok) throw new Error(signupData.error);

  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: body.email, password: body.password }),
  });
  if (!login.ok) throw new Error("login failed");

  const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0].trim();
  return { cookie, userId: signupData.user.id };
}

test("room history requires a session and membership", async () => {
  const owner = await signUpAndLogin("owner");
  const outsider = await signUpAndLogin("outsider");

  const created = await fetch(`${BASE}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: owner.cookie },
    body: JSON.stringify({ name: "history room" }),
  });
  expect(created.status).toBe(201);
  const { chatRoom } = await created.json();

  const anonymous = await fetch(`${BASE}/api/rooms/${chatRoom.id}/messages`);
  expect(anonymous.status).toBe(401);

  const notMember = await fetch(`${BASE}/api/rooms/${chatRoom.id}/messages`, {
    headers: { cookie: outsider.cookie },
  });
  expect(notMember.status).toBe(404);

  const member = await fetch(`${BASE}/api/rooms/${chatRoom.id}/messages`, {
    headers: { cookie: owner.cookie },
  });
  expect(member.status).toBe(200);
  expect((await member.json()).messages).toEqual([]);
});

test("room history rejects malformed room ids", async () => {
  const user = await signUpAndLogin("badid");
  const res = await fetch(`${BASE}/api/rooms/not-a-uuid/messages`, {
    headers: { cookie: user.cookie },
  });
  expect(res.status).toBe(400);
});

test("inviting a user to a room you are not in returns 404", async () => {
  const owner = await signUpAndLogin("inviter");
  const other = await signUpAndLogin("invitee");
  const res = await fetch(`${BASE}/api/invites`, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: other.cookie },
    body: JSON.stringify({ roomId: randomUUID(), invitedUserId: owner.userId }),
  });
  expect(res.status).toBe(404);
});
