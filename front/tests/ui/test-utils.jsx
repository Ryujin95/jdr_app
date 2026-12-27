import { MemoryRouter } from "react-router-dom";
import { render } from "@testing-library/react";
import { AuthProvider } from "../../src/context/AuthContext.jsx";
import { NotificationProvider } from "../../src/context/NotificationContext.jsx";

export function renderWithAppProviders(ui) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <NotificationProvider>{ui}</NotificationProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}
