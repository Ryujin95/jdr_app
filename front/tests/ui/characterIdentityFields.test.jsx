import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import CharacterIdentityFields from "../../src/features/campaign/components/CharacterIdentityFields.jsx";
import CharacterNarrativeFields from "../../src/features/campaign/components/CharacterNarrativeFields.jsx";

const labels = {
  nickname: "Surnom",
  firstname: "Prénom",
  lastname: "Nom",
  age: "Âge",
  clan: "Clan",
  clanPlaceholder: "Exemple de clan",
  isPlayer: "Personnage joueur",
  ownerUserId: "Joueur assigné",
  loading: "Chargement",
  choosePlayer: "Choisir un joueur",
};

afterEach(cleanup);

function ControlledFields({ layout }) {
  const [value, setValue] = useState({ nickname: "", firstname: "", lastname: "", age: "", clan: "", isPlayer: false, ownerUserId: "" });
  const onChange = (event) => {
    const { name, type, checked, value: inputValue } = event.target;
    setValue((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : inputValue }));
  };

  return <CharacterIdentityFields value={value} onChange={onChange} labels={labels} layout={layout} ownerCandidates={[{ id: 8, username: "Nyx" }]} />;
}

describe("shared character identity fields", () => {
  it("retains the create form values and explicit player checkbox interaction", () => {
    render(<ControlledFields layout="create" />);

    fireEvent.change(screen.getByLabelText("Surnom"), { target: { value: "Nyx" } });
    fireEvent.click(screen.getByLabelText("Personnage joueur"));

    expect(screen.getByLabelText("Surnom").value).toBe("Nyx");
    expect(screen.getByLabelText("Personnage joueur").checked).toBe(true);
    expect(screen.getByPlaceholderText("Exemple de clan")).toBeTruthy();
  });

  it("preserves edit mode owner assignment and player fields", () => {
    render(<ControlledFields layout="edit" />);

    fireEvent.click(screen.getByLabelText("Personnage joueur"));
    expect(screen.getByLabelText("Joueur assigné")).toBeTruthy();
    expect(screen.getByRole("option", { name: "Nyx" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Joueur assigné"), { target: { value: "8" } });
    expect(screen.getByLabelText("Joueur assigné").value).toBe("8");
  });

  it("keeps secrets editable only through the existing edit view visibility control", () => {
    const onVisibilityChange = vi.fn();
    const value = { biography: "History", strengths: "Strong", weaknesses: "Weak", secret: "Private" };
    const { container } = render(
      <CharacterNarrativeFields
        value={value}
        onChange={() => undefined}
        labels={{ biography: "Biography", strengths: "Strengths", weaknesses: "Weaknesses", secret: "Secret", visibility: "Visibility" }}
        onVisibilityChange={onVisibilityChange}
        campaignId={5}
      />
    );

    expect(container.querySelector("textarea[name=secret]").value).toBe("Private");
    fireEvent.click(container.querySelectorAll(".knowledge-btn")[3]);
    expect(onVisibilityChange).toHaveBeenCalledWith("secret");
  });
});
