// Avatar is a free-text URL a user sets on their own profile; only web image URLs are stored.
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PATCH } from "@/app/api/users/me/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: vi.fn() } } }));

const update = prisma.user.update as unknown as Mock;
const req = (body: unknown): Request => new Request("http://localhost/api/users/me", { method: "PATCH", body: JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  (auth as unknown as Mock).mockResolvedValue({ user: { id: "u1", role: "STUDENT" } });
  update.mockResolvedValue({ id: "u1" });
});

it.each(["javascript:alert(1)", "data:text/html,<script>x</script>", "ftp://x/a.png", "not a url"])("rejects avatar %s", async (avatar) => {
  expect((await PATCH(req({ avatar }))).status).toBe(400);
  expect(update).not.toHaveBeenCalled();
});

it.each(["https://cdn.example.com/a.png", "http://example.com/a.png", "/uploads/a.png"])("stores avatar %s", async (avatar) => {
  expect((await PATCH(req({ avatar }))).status).toBe(200);
  expect(update.mock.calls[0][0].data.avatar).toBe(avatar);
});

it("clears the avatar with an empty string", async () => {
  await PATCH(req({ avatar: "" }));
  expect(update.mock.calls[0][0].data.avatar).toBeNull();
});
