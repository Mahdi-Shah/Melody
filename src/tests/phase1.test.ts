import { describe, expect, it, beforeEach } from "vitest";
import {
  canCreatePlaylist,
  canStream,
  canUploadAvatar,
  canSeeStats,
  canSeeEarlyAccess,
  getPlaylistLimit,
  getDailyStreamLimit,
} from "@/lib/subscription";
import { useAppStore } from "@/stores/appStore";
import { createFullSeed } from "@/lib/seed";

describe("subscription rules", () => {
  it("limits playlists by tier", () => {
    expect(getPlaylistLimit("basic")).toBe(6);
    expect(getPlaylistLimit("silver")).toBe(100);
    expect(getPlaylistLimit("gold")).toBe(Infinity);
    expect(canCreatePlaylist("basic", 5)).toBe(true);
    expect(canCreatePlaylist("basic", 6)).toBe(false);
    expect(canCreatePlaylist("gold", 1000)).toBe(true);
  });

  it("limits daily streams for basic", () => {
    expect(getDailyStreamLimit("basic")).toBe(60);
    expect(canStream("basic", 59)).toBe(true);
    expect(canStream("basic", 60)).toBe(false);
    expect(canStream("gold", 1000)).toBe(true);
  });

  it("gates avatar download stats and early access", () => {
    expect(canUploadAvatar("basic")).toBe(false);
    expect(canUploadAvatar("silver")).toBe(true);
    expect(canSeeStats("gold")).toBe(true);
    expect(canSeeStats("silver")).toBe(false);
    expect(canSeeEarlyAccess("gold")).toBe(true);
    expect(canSeeEarlyAccess("basic")).toBe(false);
  });
});

describe("auth store", () => {
  beforeEach(() => {
    const seed = createFullSeed();
    useAppStore.setState({
      hydrated: true,
      currentUserId: null,
      users: seed.users,
      tracks: seed.tracks,
      albums: seed.albums,
      playlists: seed.playlists,
      notifications: seed.notifications,
      tickets: seed.tickets,
      payouts: seed.payouts,
      prices: seed.prices,
      recentPlaylistIds: [],
    });
  });

  it("logs in with valid demo credentials", () => {
    const res = useAppStore.getState().login("nima@demo.com", "demo1234");
    expect(res.ok).toBe(true);
    expect(useAppStore.getState().currentUserId).toBe("user_listener_gold");
  });

  it("rejects invalid credentials", () => {
    const res = useAppStore.getState().login("nima@demo.com", "wrong");
    expect(res.ok).toBe(false);
    expect(useAppStore.getState().currentUserId).toBeNull();
  });

  it("registers a listener and assigns username", () => {
    const res = useAppStore.getState().registerListener({
      displayName: "تست کاربر",
      email: "testuser@example.com",
      password: "secret12",
      birthDate: "2000-01-01",
      gender: "other",
    });
    expect(res.ok).toBe(true);
    const user = useAppStore.getState().getCurrentUser();
    expect(user?.displayName).toBe("تست کاربر");
    expect(user?.username).toBeTruthy();
    expect(user?.subscriptionTier).toBe("basic");
  });
});

describe("playlists and notifications", () => {
  beforeEach(() => {
    const seed = createFullSeed();
    useAppStore.setState({
      hydrated: true,
      currentUserId: "user_listener_basic",
      users: seed.users,
      tracks: seed.tracks,
      albums: seed.albums,
      playlists: seed.playlists,
      notifications: seed.notifications,
      tickets: seed.tickets,
      payouts: seed.payouts,
      prices: seed.prices,
      recentPlaylistIds: [],
    });
  });

  it("enforces playlist ceiling for basic users", () => {
    // basic user already has 1 playlist in seed; create until limit
    const state = useAppStore.getState();
    for (let i = 0; i < 5; i++) {
      const res = state.createPlaylist(`پلی ${i}`);
      expect(res.ok).toBe(true);
    }
    const blocked = useAppStore.getState().createPlaylist("extra");
    expect(blocked.ok).toBe(false);
  });

  it("marks a notification as read", () => {
    const notif = useAppStore
      .getState()
      .notifications.find((n) => n.userId === "user_listener_basic" && !n.read);
    expect(notif).toBeTruthy();
    useAppStore.getState().markNotificationRead(notif!.id);
    const updated = useAppStore.getState().notifications.find((n) => n.id === notif!.id);
    expect(updated?.read).toBe(true);
  });

  it("marks all notifications as read", () => {
    useAppStore.getState().markAllNotificationsRead();
    const unread = useAppStore
      .getState()
      .notifications.filter((n) => n.userId === "user_listener_basic" && !n.read);
    expect(unread).toHaveLength(0);
  });
});

describe("player repeat and shuffle helpers", () => {
  it("cycles repeat modes correctly", () => {
    const cycle = (mode: "off" | "all" | "one") =>
      mode === "off" ? "all" : mode === "all" ? "one" : "off";
    expect(cycle("off")).toBe("all");
    expect(cycle("all")).toBe("one");
    expect(cycle("one")).toBe("off");
  });

  it("records streams and blocks basic after limit", () => {
    const seed = createFullSeed();
    useAppStore.setState({
      hydrated: true,
      currentUserId: "user_listener_basic",
      users: seed.users.map((u) =>
        u.id === "user_listener_basic"
          ? { ...u, dailyStreamCount: 60, dailyStreamDate: new Date().toISOString().slice(0, 10) }
          : u
      ),
      tracks: seed.tracks,
      albums: seed.albums,
      playlists: seed.playlists,
      notifications: seed.notifications,
      tickets: seed.tickets,
      payouts: seed.payouts,
      prices: seed.prices,
      recentPlaylistIds: [],
    });
    const res = useAppStore.getState().recordStream("track_1");
    expect(res.ok).toBe(false);
  });
});

describe("admin artist approval", () => {
  beforeEach(() => {
    const seed = createFullSeed();
    useAppStore.setState({
      hydrated: true,
      currentUserId: "user_admin",
      users: seed.users,
      tracks: seed.tracks,
      albums: seed.albums,
      playlists: seed.playlists,
      notifications: seed.notifications,
      tickets: seed.tickets,
      payouts: seed.payouts,
      prices: seed.prices,
      recentPlaylistIds: [],
    });
  });

  it("approves pending artist", () => {
    useAppStore.getState().approveArtist("user_artist_pending");
    const artist = useAppStore.getState().getUser("user_artist_pending");
    expect(artist?.artistProfile?.status).toBe("approved");
    expect(artist?.artistProfile?.verified).toBe(true);
  });
});
