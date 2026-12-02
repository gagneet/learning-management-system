// Avatar is a free-text URL a user sets on their own profile; only web image URLs are stored.
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PATCH } from "@/app/api/users/me/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: vi.fn(), findUnique: vi.fn() } } }));

const update = prisma.user.update as unknown as Mock;
const findUnique = prisma.user.findUnique as unknown as Mock;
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

// Profile rule (lib/profile-rules.ts): students under 15 write no free text, and only staff change a student's date of birth.
describe("student free text and date of birth", () => {
  const asRole = (role: string) => (auth as unknown as Mock).mockResolvedValue({ user: { id: "u1", role } });

  it("negative: a student under 15 can't set a bio", async () => {
    findUnique.mockResolvedValue({ dateOfBirth: new Date(Date.now() - 10 * 365.25 * 86_400_000) });
    expect((await PATCH(req({ bio: "hello" }))).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });
  it("negative: a student under 15 can't rename themselves either", async () => {
    findUnique.mockResolvedValue({ dateOfBirth: new Date(Date.now() - 10 * 365.25 * 86_400_000) });
    expect((await PATCH(req({ name: "Anything" }))).status).toBe(403);
  });
  it("negative: a student with no date of birth counts as under 15", async () => {
    findUnique.mockResolvedValue({ dateOfBirth: null });
    expect((await PATCH(req({ bio: "hello" }))).status).toBe(403);
  });
  it("positive: a student of 15+ can, and clearing the bio is always allowed", async () => {
    findUnique.mockResolvedValue({ dateOfBirth: new Date(Date.now() - 16 * 365.25 * 86_400_000) });
    expect((await PATCH(req({ bio: "hello" }))).status).toBe(200);
    findUnique.mockResolvedValue({ dateOfBirth: null });
    expect((await PATCH(req({ bio: "" }))).status).toBe(200);
  });
  it("negative: a student can't change their own date of birth (it sets their age band)", async () => {
    expect((await PATCH(req({ dateOfBirth: "2000-01-01" }))).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });
  it("negative: a student can't set their own age tier either (review on #91)", async () => {
    expect((await PATCH(req({ ageTier: "TIER3" }))).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });
  it("positive: staff set their bio and date of birth without an age check", async () => {
    asRole("TEACHER");
    expect((await PATCH(req({ bio: "Maths tutor", dateOfBirth: "1990-05-01" }))).status).toBe(200);
    expect(findUnique).not.toHaveBeenCalled();
  });
});
