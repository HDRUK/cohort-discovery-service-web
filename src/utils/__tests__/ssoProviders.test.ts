import VpnKeyRounded from "@mui/icons-material/VpnKeyRounded";
import ShieldRounded from "@mui/icons-material/ShieldRounded";
import Google from "@mui/icons-material/Google";
import Microsoft from "@mui/icons-material/Microsoft";
import X from "@mui/icons-material/X";
import { getProviderIcon } from "../ssoProviders";

describe("getProviderIcon", () => {
  it("shows the matching brand icon on a known provider's login button", () => {
    expect(getProviderIcon("google")).toBe(Google);
    expect(getProviderIcon("keycloak")).toBe(ShieldRounded);
  });

  it("matches the slug regardless of case", () => {
    expect(getProviderIcon("Google")).toBe(Google);
    expect(getProviderIcon("KEYCLOAK")).toBe(ShieldRounded);
  });

  it("uses the same icon for providers that share a brand", () => {
    expect(getProviderIcon("azure")).toBe(Microsoft);
    expect(getProviderIcon("twitter")).toBe(X);
  });

  it("falls back to a generic key icon so an unknown provider still gets a button icon", () => {
    expect(getProviderIcon("my-university-sso")).toBe(VpnKeyRounded);
    expect(getProviderIcon("")).toBe(VpnKeyRounded);
  });
});
