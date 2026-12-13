import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { createBrowserRouter, RouterProvider } from "react-router";
import { AuthProvider } from "./auth/AuthContext.tsx";
import SocketProvider from "./socket/SocketContext.tsx";
import AuthPage from "./components/auth/AuthPage.tsx";
import RequireAuth from "./components/auth/RequireAuth.tsx";
import RoomPage from "./components/rooms/roomPage.tsx";
import Layout from "./components/Layout.tsx";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <App /> },
      { path: "/auth/login", element: <AuthPage mode="login" /> },
      { path: "/auth/signup", element: <AuthPage mode="sign-up" /> },
      {
        element: <RequireAuth />,
        children: [{ path: "/rooms/:roomId", element: <RoomPage /> }],
      },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <SocketProvider>
        <RouterProvider router={router} />
      </SocketProvider>
    </AuthProvider>
  </StrictMode>,
);
