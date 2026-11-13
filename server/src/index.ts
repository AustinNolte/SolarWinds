import "dotenv/config";
import express, { type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import { authRouter } from "./routes/auth.js";
import { chatRoomRouter } from "./routes/chatRooms.js";
import { requireAuth } from "./middleware/requireAuth.js";
import cors, { CorsOptions } from "cors";
import { WebSocketServer } from "ws";
import { createServer } from "node:http";
import { getUserFromRequest } from "./middleware/getUserFromRequest.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

const corsOptions: CorsOptions = {
  origin: process.env.FRONTEND_ADDRESS ?? "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
};
const wss = new WebSocketServer({ noServer: true });
const server = createServer(app);

app.use(express.json());
app.use(cors(corsOptions));
app.use(cookieParser());

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api", requireAuth, chatRoomRouter);

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

wss.on("connection", (ws, req: Request) => {
  ws.on("message", (data) => {
    console.log("message recieved: ", data.toString());
    ws.send("message recieved");
  });
});

server.on("upgrade", async (req: Request, socket, head) => {
  const user = await getUserFromRequest(req);
  if (!user) {
    socket.end("HTTP/1.1 401 unauthorized\r\n\r\n");
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, req);
  });
});
