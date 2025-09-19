import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { UrlProvider } from "./context/UrlContext";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <BrowserRouter>
    <UrlProvider>
      <App />
    </UrlProvider>
  </BrowserRouter>
);

