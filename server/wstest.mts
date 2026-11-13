import { WebSocket } from "ws";

const signUpBody = {
  name: `test+${Date.now()}`,
  email: `test+${Date.now()}@email.com`,
  password: `Test+123+!${Date.now()}password`,
};

const loginBody = {
  email: signUpBody.email,
  password: signUpBody.password,
};

const signupResponse = await fetch("http://localhost:3000/api/auth/signup", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(signUpBody),
});

const data = await signupResponse.json();

if (signupResponse.ok) {
  console.log("signed up");
  const loginResponse = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginBody),
  });
  const data = await loginResponse.json();
  if (loginResponse.ok) {
    console.log("logged in");

    const setCookie = loginResponse.headers.get("set-cookie") ?? "";
    const sessionCookie = setCookie.split(";")[0].trim();

    console.log("sessionCookie=", sessionCookie);

    const ws = new WebSocket("ws://localhost:3000", { headers: { cookie: sessionCookie } });

    ws.on("open", () => {
      console.log("CONNECTED");
      ws.close();
    });
    ws.on("error", (e) => console.log("ERROR:", e.message));
  } else {
    console.log(data.error);
  }
} else {
  console.log(data.error);
}
