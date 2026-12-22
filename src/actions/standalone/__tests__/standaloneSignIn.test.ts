import { setAccessTokenCookie } from "@/lib/authCookie";
import { ApiError } from "@/lib/https";
import { API_ROUTES } from "@/lib/apiRoutes";
import { apiPost } from "@/server/api";
import { SignInPost } from "@/types/api";
import standaloneSignIn from "../standaloneSignIn";

jest.mock("@/server/api", () => ({ apiPost: jest.fn() }));
jest.mock("@/lib/authCookie", () => ({ setAccessTokenCookie: jest.fn() }));

const mockApiPost = apiPost as jest.MockedFunction<typeof apiPost>;
const mockSetCookie = setAccessTokenCookie as jest.MockedFunction<
  typeof setAccessTokenCookie
>;

const credentials: SignInPost = {
  email: "user@example.com",
  password: "not-a-real-password",
};
const signIn = () => standaloneSignIn(credentials);

describe("standaloneSignIn", () => {
  it("sends the credentials without a session token and stores the token it gets back", async () => {
    mockApiPost.mockResolvedValue({ data: { access_token: "new-token" } });
    mockSetCookie.mockResolvedValue(true);

    await expect(signIn()).resolves.toBe(true);

    expect(mockApiPost).toHaveBeenCalledWith(null, API_ROUTES.signIn, credentials);
    expect(mockSetCookie).toHaveBeenCalledWith("new-token");
  });

  it("fails when the API returns no token, without setting a cookie", async () => {
    mockApiPost.mockResolvedValue({ data: {} });

    await expect(signIn()).resolves.toBe(false);

    expect(mockSetCookie).not.toHaveBeenCalled();
  });

  it("fails without throwing for wrong credentials (401), so the form can say so", async () => {
    mockApiPost.mockRejectedValue(new ApiError(401, "Unauthorised"));

    await expect(signIn()).resolves.toBe(false);
  });

  it("rethrows other API errors instead of reporting them as wrong credentials", async () => {
    const serverError = new ApiError(500, "Server error");
    mockApiPost.mockRejectedValue(serverError);

    await expect(signIn()).rejects.toBe(serverError);
  });
});
