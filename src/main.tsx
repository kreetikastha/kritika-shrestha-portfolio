import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./styles-animated.css";

const isAdminRoute = window.location.pathname.replace(/\/+$/, "") === "/admin";
const isTermsRoute = window.location.pathname.replace(/\/+$/, "") === "/terms";
const App = lazy(() =>
  isAdminRoute
    ? import("./AdminApp")
    : isTermsRoute
      ? import("./TermsApp")
      : import("./App"),
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense
      fallback={
        <main className="section-wrap" role="status">
          Loading portfolio…
        </main>
      }
    >
      <App />
    </Suspense>
  </React.StrictMode>,
);
