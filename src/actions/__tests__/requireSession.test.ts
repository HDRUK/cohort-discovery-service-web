import fs from "fs";
import path from "path";
import { apiDelete, apiGet, apiPost, apiPut } from "@/server/api";

jest.mock("@/server/api");
jest.mock("@/server/session", () => ({
  ...jest.requireActual("@/server/session"),
  requireSession: jest.fn().mockRejectedValue(new Error("no session")),
}));

const actionsDir = path.join(__dirname, "..");

const actionFiles = fs
  .readdirSync(actionsDir, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ts") && !file.includes("__tests__"))
  // Signing in is how a session starts, so it can't require one
  .filter((file) => file !== path.join("standalone", "standaloneSignIn.ts"))
  .sort();

describe("server actions", () => {
  it("are all found", () => {
    expect(actionFiles.length).toBeGreaterThan(30);
  });

  it.each(actionFiles)(
    "%s exports only its action, which stops without a session before calling the API",
    async (file) => {
      const actionModule = await import(path.join(actionsDir, file));
      expect(Object.keys(actionModule)).toEqual(["default"]);
      const action = actionModule.default;
      expect(typeof action).toBe("function");

      // Empty objects so actions that destructure their arguments get past their signature
      await expect(action({}, {}, {}, {})).rejects.toThrow("no session");

      [apiGet, apiPost, apiPut, apiDelete].forEach((call) =>
        expect(call).not.toHaveBeenCalled(),
      );
    },
  );
});
