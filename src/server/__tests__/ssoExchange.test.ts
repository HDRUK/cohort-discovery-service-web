import { setAccessTokenCookie } from "@/lib/authCookie";
import { ApiError } from "@/lib/https";
import { API_ROUTES } from "@/lib/apiRoutes";
import { apiPost } from "@/server/api";
import ssoExchange from "../ssoExchange";

jest.mock("@/server/api", () => ({ apiPost: jest.fn() }));
jest.mock("@/lib/authCookie", () => ({ setAccessTokenCookie: jest.fn() }));

const mockApiPost = apiPost as jest.MockedFunction<typeof apiPost>;
const mockSetCookie = setAccessTokenCookie as jest.MockedFunction<
  typeof setAccessTokenCookie
>;

describe("ssoExchange", () => {
  it("exchanges the SSO code for a token and stores it", async () => {
    mockApiPost.mockResolvedValue({ data: { access_token: "new-token" } });
    mockSetCookie.mockResolvedValue(true);

    await expect(ssoExchange("sso-code")).resolves.toBe(true);

    expect(mockApiPost).toHaveBeenCalledWith(null, API_ROUTES.ssoExchange, {
      code: "sso-code",
    });
    expect(mockSetCookie).toHaveBeenCalledWith("new-token");
  });

  it("fails when the API returns no token, without setting a cookie", async () => {
    mockApiPost.mockResolvedValue({ data: {} });

    await expect(ssoExchange("sso-code")).resolves.toBe(false);

    expect(mockSetCookie).not.toHaveBeenCalled();
  });

  it.each([401, 422, 500])(
    "returns false for any API error (%s), so the callback shows the SSO error page without logging an expected rejection",
    async (status) => {
      mockApiPost.mockRejectedValue(new ApiError(status, "Rejected"));

      await expect(ssoExchange("sso-code")).resolves.toBe(false);
    },
  );

  it("rethrows errors that don't come from the API, so the callback logs them before showing the error page", async () => {
    const networkError = new TypeError("fetch failed");
    mockApiPost.mockRejectedValue(networkError);

    await expect(ssoExchange("sso-code")).rejects.toBe(networkError);
  });
});
