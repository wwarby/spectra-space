import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "../../website/app/api/submit-issue/route";

describe("Website submit-issue API Route", () => {
  const mockRequest = (body) => {
    return {
      json: async () => body
    };
  };

  beforeEach(() => {
    vi.stubEnv("GITHUB_TOKEN", "mock_github_token");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns 400 error when required fields are missing", async () => {
    const req = mockRequest({ name: "Demo" }); // missing email, subject, message
    const res = await POST(req);
    
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Missing required fields");
  });

  it("returns 500 error when GITHUB_TOKEN environment variable is missing", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    const req = mockRequest({
      email: "test@example.com",
      subject: "My Issue",
      message: "Hello world"
    });
    
    const res = await POST(req);
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toContain("Support queue integration not set up");
  });

  it("sends correct markdown body and returns 200 on success", async () => {
    const mockFetchResponse = {
      ok: true,
      status: 200,
      json: async () => ({ number: 123 })
    };
    
    global.fetch.mockResolvedValueOnce(mockFetchResponse);
    
    const req = mockRequest({
      name: "Alice",
      email: "alice@example.com",
      subject: "Bug Report",
      message: "Something broke!",
      telemetry: {
        os: "macOS",
        userAgent: "Chrome",
        language: "en-US",
        screenSize: "1920x1080",
        arch: "arm64"
      },
      attachments: [
        {
          name: "log.txt",
          type: "text/plain",
          data: Buffer.from("System is running fine\nError at line 12").toString("base64")
        }
      ]
    });
    
    const res = await POST(req);
    expect(res.status).toBe(200);
    
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.issueNumber).toBe(123);
    
    // Verify fetch parameters
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe("https://api.github.com/repos/wwarby/spectra-space/issues");
    expect(options.method).toBe("POST");
    expect(options.headers["Authorization"]).toBe("token mock_github_token");
    
    const bodyObj = JSON.parse(options.body);
    expect(bodyObj.title).toBe("[Support Feedback] Bug Report");
    expect(bodyObj.body).toContain("alice@example.com");
    expect(bodyObj.body).toContain("Something broke!");
    expect(bodyObj.body).toContain("System is running fine");
  });

  it("returns github api status and message on github failure", async () => {
    const mockFetchResponse = {
      ok: false,
      status: 403,
      json: async () => ({ message: "Rate limit exceeded" })
    };
    
    global.fetch.mockResolvedValueOnce(mockFetchResponse);
    
    const req = mockRequest({
      email: "bob@example.com",
      subject: "Help",
      message: "I need help"
    });
    
    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toBe("Failed to log support ticket");
    expect(data.details).toBe("Rate limit exceeded");
  });
});
