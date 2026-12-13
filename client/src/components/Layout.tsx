import { Outlet } from "react-router";
import InviteNotifications from "./notifications/inviteNotifications";

export default function Layout() {
  return (
    <>
      <InviteNotifications />
      <Outlet />
    </>
  );
}
