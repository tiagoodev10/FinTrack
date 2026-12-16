const crypto = require("crypto");

const mockGoogleClient = {
	generateCodeVerifierAsync: jest.fn(),
	generateAuthUrl: jest.fn(),
	getToken: jest.fn(),
	verifyIdToken: jest.fn()
};
const mockTransaction = { LOCK: { UPDATE: "UPDATE" } };

jest.mock("google-auth-library", () => ({
	OAuth2Client: jest.fn(() => mockGoogleClient)
}));
jest.mock("bcrypt", () => ({
	hash: jest.fn().mockResolvedValue("password-hash")
}));
jest.mock("../src/config/database", () => ({
	models: {
		User: {
			findOne: jest.fn(),
			create: jest.fn(),
			findByPk: jest.fn()
		},
		RefreshToken: { create: jest.fn() },
		GoogleAuthCode: {
			destroy: jest.fn(),
			create: jest.fn(),
			findOne: jest.fn()
		}
	},
	sequelize: {
		transaction: jest.fn((callback) => callback(mockTransaction))
	}
}));

const database = require("../src/config/database");
const authController = require("../src/controllers/authController");

const createResponse = () => ({
	cookie: jest.fn(),
	clearCookie: jest.fn(),
	redirect: jest.fn(),
	status: jest.fn().mockReturnThis(),
	json: jest.fn()
});

describe("Google OAuth authentication", () => {
	const originalEnvironment = { ...process.env };

	beforeEach(() => {
		jest.clearAllMocks();
		delete process.env.GOOGLE_CLIENT_ID;
		delete process.env.GOOGLE_CLIENT_SECRET;
		delete process.env.GOOGLE_REDIRECT_URI;
		process.env.OAUTH_CLIENT_ID = "test-client-id";
		process.env.OAUTH_CLIENT_SECRET = "test-client-secret";
		process.env.PORT = "3000";
		process.env.FRONTEND_URL = "http://localhost:5500";
		process.env.JWT_ACCESS_SECRET = "test-access-secret";
		process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
	});

	afterAll(() => {
		process.env = originalEnvironment;
	});

	it("starts authorization with a CSRF state cookie and PKCE challenge", async () => {
		mockGoogleClient.generateCodeVerifierAsync.mockResolvedValue({
			codeVerifier: "verifier",
			codeChallenge: "challenge"
		});
		mockGoogleClient.generateAuthUrl.mockReturnValue("https://accounts.google.com/oauth");
		const response = createResponse();

		await authController.googleStart({}, response);

		expect(response.cookie).toHaveBeenCalledWith(
			"fintrack-google-state",
			expect.any(String),
			expect.objectContaining({ httpOnly: true, sameSite: "lax" })
		);
		expect(response.cookie).toHaveBeenCalledWith(
			"fintrack-google-verifier",
			"verifier",
			expect.objectContaining({ httpOnly: true })
		);
		expect(mockGoogleClient.generateAuthUrl).toHaveBeenCalledWith(expect.objectContaining({
			code_challenge: "challenge",
			code_challenge_method: "S256"
		}));
	});

	it("rejects a callback whose state does not match the browser cookie", async () => {
		const response = createResponse();

		await authController.googleCallback({
			headers: { cookie: "fintrack-google-state=expected; fintrack-google-verifier=verifier" },
			query: { state: "attacker-controlled", code: "authorization-code" }
		}, response);

		expect(response.redirect).toHaveBeenCalledWith(
			302,
			"http://localhost:5500/auth/google/callback#error=google_auth_failed"
		);
		expect(mockGoogleClient.getToken).not.toHaveBeenCalled();
	});

	it("validates the Google identity, links by immutable subject, and returns a one-time code in the URL fragment", async () => {
		const state = "random-browser-state";
		mockGoogleClient.getToken.mockResolvedValue({ tokens: { id_token: "google-id-token" } });
		mockGoogleClient.verifyIdToken.mockResolvedValue({
			getPayload: () => ({
				sub: "google-subject",
				email: "person@example.com",
				email_verified: true,
				name: "Example Person"
			})
		});
		database.models.User.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
		database.models.User.create.mockResolvedValue({ id_user: 7 });
		const response = createResponse();

		await authController.googleCallback({
			headers: {
				cookie: `fintrack-google-state=${state}; fintrack-google-verifier=code-verifier`
			},
			query: { state, code: "authorization-code" }
		}, response);

		expect(mockGoogleClient.getToken).toHaveBeenCalledWith({
			code: "authorization-code",
			codeVerifier: "code-verifier"
		});
		expect(mockGoogleClient.verifyIdToken).toHaveBeenCalledWith({
			idToken: "google-id-token",
			audience: "test-client-id"
		});
		expect(database.models.User.create).toHaveBeenCalledWith(expect.objectContaining({
			email: "person@example.com",
			google_subject: "google-subject"
		}), { transaction: mockTransaction });

		const redirectUrl = new URL(response.redirect.mock.calls[0][1]);
		const code = new URLSearchParams(redirectUrl.hash.slice(1)).get("code");
		expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(database.models.GoogleAuthCode.create).toHaveBeenCalledWith(expect.objectContaining({
			id_user: 7,
			token_hash: crypto.createHash("sha256").update(code).digest("hex")
		}));
	});

	it("consumes each exchange code once and returns the established session", async () => {
		const code = crypto.randomBytes(32).toString("base64url");
		const authCode = { id_user: 7, destroy: jest.fn() };
		database.models.GoogleAuthCode.findOne
			.mockResolvedValueOnce(authCode)
			.mockResolvedValueOnce(null);
		database.models.User.findByPk.mockResolvedValue({
			id_user: 7,
			name_user: "Example Person",
			email: "person@example.com"
		});
		const firstResponse = createResponse();
		const secondResponse = createResponse();

		await authController.googleExchange({ body: { code } }, firstResponse);
		await authController.googleExchange({ body: { code } }, secondResponse);

		expect(authCode.destroy).toHaveBeenCalledWith({ transaction: mockTransaction });
		expect(firstResponse.status).toHaveBeenCalledWith(200);
		expect(firstResponse.json).toHaveBeenCalledWith(expect.objectContaining({
			user: { id_user: 7, name_user: "Example Person", email: "person@example.com" }
		}));
		expect(secondResponse.status).toHaveBeenCalledWith(401);
	});
});
