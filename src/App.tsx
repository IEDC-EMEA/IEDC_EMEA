// import React from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { Home, Team, Event, Entrepreneurs, Reports, SubmitIdea } from "@/pages";

import SingleEvent from "@/pages/SingleEvent";
import { GuestLayout } from "@/layout";

import AdminLayout from "@/layout/adminLayout";
import AdminFeedback from "@/pages/admin/feedback";
import Dashboard from "@/pages/admin/dashboard";
import Emirise from "./pages/Emirise";
import AdminProgrammes from "./pages/admin/programmes";
import AdminSettings from "./pages/admin/settings";
import AdminTeam from "./pages/admin/team";
import AdminActivity from "./pages/admin/activity";
import Events from "./pages/admin/events";
import AdminEntrepreneurs from "./pages/admin/entrepreneurs";
import AdminReports from "./pages/admin/reports";
import FundTransactions from "./pages/admin/fund_transaction";
import AdminIdeas from "./pages/admin/ideas";

// import FormData from "@/pages/admin/formdata";

import Login from "./pages/admin/login";
import ResetPassword from "./pages/admin/resetPassword";
import NotFound from "./pages/NotFound";
import Launch from "./pages/Launch";



const router = createBrowserRouter([
  // Full-screen launch page: no header or footer, so it sits outside the site layout.
  { path: "/launch", element: <Launch /> },
  {
    path: "/",
    element: <GuestLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/team", element: <Team /> },
      { path: "/events", element: <Event /> },
      { path: "/emirise", element: <Emirise /> },
      { path: "/event/:id", element: <SingleEvent /> },
      { path: "/entrepreneurs", element: <Entrepreneurs /> },
      { path: "/reports", element: <Reports /> },
      { path: "/submit-idea", element: <SubmitIdea /> },
      { path: "*", element: <NotFound /> },
    ],
  },

  {
    path: "/dashboard",
    element: <AdminLayout />,
    children: [
      {
        path: ".",
        element: <Navigate to="" />,
      },
      {
        path: "",
        element: <Dashboard />,
      },
      {
        path: "settings",
        element: <AdminSettings />,
      },
      {
        path: "events",
        element: <Events />,
      },
      {
        path: "transactions",
        element: <FundTransactions />,
      },
      {
        path: "entrepreneurs",
        element: <AdminEntrepreneurs />,
      },
      {
        path: "reports",
        element: <AdminReports />,
      },
      { path: "feedback", element: <AdminFeedback /> },
      { path: "ideas", element: <AdminIdeas /> },
      { path: "programmes", element: <AdminProgrammes /> },
      { path: "team", element: <AdminTeam /> },
      { path: "activity", element: <AdminActivity /> },

    ],
  },
  {
    path: "/signin",
    element: <Login />,
  },
  {
    path: "/reset-password",
    element: <ResetPassword />,
  },
]);

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
    </>
  );
}
