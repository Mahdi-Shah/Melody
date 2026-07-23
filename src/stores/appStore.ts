"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createFullSeed } from "@/lib/seed";
import type {
  Album,
  AppNotification,
  ArtistPayout,
  ArtistStatus,
  Playlist,
  SubscriptionPrices,
  SubscriptionTier,
  Ticket,
  TicketStatus,
  Track,
  User,
  UserRole,
  UserSettings,
} from "@/lib/types";
import { canCreatePlaylist, canStream } from "@/lib/subscription";
import { todayISO, uid } from "@/lib/utils";

interface AppState {
  hydrated: boolean;
  currentUserId: string | null;
  users: User[];
  tracks: Track[];
  albums: Album[];
  playlists: Playlist[];
  notifications: AppNotification[];
  tickets: Ticket[];
  payouts: ArtistPayout[];
  prices: SubscriptionPrices;
  recentPlaylistIds: string[];

  setHydrated: (v: boolean) => void;
  resetToSeed: () => void;

  getCurrentUser: () => User | null;
  getUser: (id: string) => User | undefined;
  getTrack: (id: string) => Track | undefined;
  getAlbum: (id: string) => Album | undefined;

  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  registerListener: (data: {
    displayName: string;
    email: string;
    password: string;
    birthDate: string;
    gender: User["gender"];
  }) => { ok: boolean; error?: string };
  registerArtist: (data: {
    email: string;
    password: string;
    stageName: string;
    sampleWorks: string;
  }) => { ok: boolean; error?: string };
  requestPasswordReset: (email: string) => { ok: boolean; message: string };

  updateUser: (id: string, patch: Partial<User>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  deleteAccount: () => void;
  followUser: (targetId: string) => void;
  unfollowUser: (targetId: string) => void;
  setSubscription: (tier: SubscriptionTier, months: number) => void;

  createPlaylist: (name: string) => { ok: boolean; error?: string; playlist?: Playlist };
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => { ok: boolean; error?: string };
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  touchRecentPlaylist: (id: string) => void;

  addTrack: (track: Omit<Track, "id" | "createdAt" | "streams" | "listeners">) => Track;
  updateTrack: (id: string, patch: Partial<Track>) => void;
  deleteTrack: (id: string) => void;
  addAlbum: (album: Omit<Album, "id" | "createdAt">) => Album;
  updateAlbum: (id: string, patch: Partial<Album>) => void;
  deleteAlbum: (id: string) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  addNotification: (n: Omit<AppNotification, "id" | "createdAt" | "read">) => void;

  approveArtist: (userId: string) => void;
  rejectArtist: (userId: string, reason: string) => void;
  replyTicket: (ticketId: string, body: string) => void;
  setTicketStatus: (ticketId: string, status: TicketStatus) => void;
  settlePayout: (payoutId: string) => void;
  updatePrices: (prices: SubscriptionPrices) => void;

  recordStream: (trackId: string) => { ok: boolean; error?: string };
}

function usernameFromEmail(email: string) {
  return email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase() + "_" + Math.floor(Math.random() * 999);
}

const seed = createFullSeed();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      currentUserId: null,
      users: seed.users,
      tracks: seed.tracks,
      albums: seed.albums,
      playlists: seed.playlists,
      notifications: seed.notifications,
      tickets: seed.tickets,
      payouts: seed.payouts,
      prices: seed.prices,
      recentPlaylistIds: ["pl_1", "pl_2"],

      setHydrated: (v) => set({ hydrated: v }),

      resetToSeed: () => {
        const s = createFullSeed();
        set({
          currentUserId: null,
          users: s.users,
          tracks: s.tracks,
          albums: s.albums,
          playlists: s.playlists,
          notifications: s.notifications,
          tickets: s.tickets,
          payouts: s.payouts,
          prices: s.prices,
          recentPlaylistIds: ["pl_1", "pl_2"],
        });
      },

      getCurrentUser: () => {
        const { currentUserId, users } = get();
        return users.find((u) => u.id === currentUserId) ?? null;
      },

      getUser: (id) => get().users.find((u) => u.id === id),
      getTrack: (id) => get().tracks.find((t) => t.id === id),
      getAlbum: (id) => get().albums.find((a) => a.id === id),

      login: (email, password) => {
        const user = get().users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        if (!user) return { ok: false, error: "ایمیل یا رمز عبور نادرست است." };
        set({ currentUserId: user.id });
        return { ok: true, user };
      },

      logout: () => set({ currentUserId: null }),

      registerListener: (data) => {
        if (get().users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
          return { ok: false, error: "این ایمیل قبلاً ثبت شده است." };
        }
        const user: User = {
          id: uid("user"),
          role: "listener",
          displayName: data.displayName,
          username: usernameFromEmail(data.email),
          email: data.email,
          password: data.password,
          gender: data.gender,
          birthDate: data.birthDate,
          subscriptionTier: "basic",
          followers: [],
          following: [],
          dailyStreamCount: 0,
          dailyStreamDate: todayISO(),
          settings: { notificationsEnabled: true, volume: 0.8, language: "fa" },
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ users: [...s.users, user], currentUserId: user.id }));
        return { ok: true };
      },

      registerArtist: (data) => {
        if (get().users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
          return { ok: false, error: "این ایمیل قبلاً ثبت شده است." };
        }
        const user: User = {
          id: uid("user"),
          role: "artist",
          displayName: data.stageName,
          username: usernameFromEmail(data.email),
          email: data.email,
          password: data.password,
          subscriptionTier: "basic",
          followers: [],
          following: [],
          dailyStreamCount: 0,
          dailyStreamDate: todayISO(),
          settings: { notificationsEnabled: true, volume: 0.8, language: "fa" },
          artistProfile: {
            bio: "",
            verified: false,
            status: "pending",
            sampleWorks: data.sampleWorks,
            stageName: data.stageName,
          },
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          users: [...s.users, user],
          currentUserId: user.id,
          notifications: [
            ...s.notifications,
            {
              id: uid("notif"),
              userId: user.id,
              title: "درخواست ارسال شد",
              body: "حساب هنرمندی شما در وضعیت «در انتظار تأیید» است.",
              read: false,
              createdAt: new Date().toISOString(),
            },
            {
              id: uid("notif"),
              userId: "user_admin",
              title: "درخواست هنرمند جدید",
              body: `${data.stageName} درخواست تأیید داده است.`,
              read: false,
              href: "/admin/artist-requests",
              createdAt: new Date().toISOString(),
            },
            {
              id: uid("notif"),
              userId: "user_support",
              title: "درخواست هنرمند جدید",
              body: `${data.stageName} درخواست تأیید داده است.`,
              read: false,
              href: "/admin/artist-requests",
              createdAt: new Date().toISOString(),
            },
          ],
        }));
        return { ok: true };
      },

      requestPasswordReset: (email) => {
        const exists = get().users.some((u) => u.email.toLowerCase() === email.toLowerCase());
        return {
          ok: true,
          message: exists
            ? "لینک بازیابی به ایمیل شما ارسال شد (ماک)."
            : "اگر این ایمیل ثبت شده باشد، لینک بازیابی ارسال می‌شود.",
        };
      },

      updateUser: (id, patch) =>
        set((s) => ({
          users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        })),

      updateSettings: (patch) => {
        const user = get().getCurrentUser();
        if (!user) return;
        get().updateUser(user.id, { settings: { ...user.settings, ...patch } });
      },

      deleteAccount: () => {
        const id = get().currentUserId;
        if (!id) return;
        set((s) => ({
          users: s.users.filter((u) => u.id !== id),
          playlists: s.playlists.filter((p) => p.ownerId !== id),
          currentUserId: null,
        }));
      },

      followUser: (targetId) => {
        const me = get().getCurrentUser();
        if (!me || me.id === targetId) return;
        set((s) => ({
          users: s.users.map((u) => {
            if (u.id === me.id && !u.following.includes(targetId)) {
              return { ...u, following: [...u.following, targetId] };
            }
            if (u.id === targetId && !u.followers.includes(me.id)) {
              return { ...u, followers: [...u.followers, me.id] };
            }
            return u;
          }),
        }));
      },

      unfollowUser: (targetId) => {
        const me = get().getCurrentUser();
        if (!me) return;
        set((s) => ({
          users: s.users.map((u) => {
            if (u.id === me.id) {
              return { ...u, following: u.following.filter((id) => id !== targetId) };
            }
            if (u.id === targetId) {
              return { ...u, followers: u.followers.filter((id) => id !== me.id) };
            }
            return u;
          }),
        }));
      },

      setSubscription: (tier, months) => {
        const me = get().getCurrentUser();
        if (!me) return;
        const expires = new Date();
        expires.setMonth(expires.getMonth() + months);
        get().updateUser(me.id, {
          subscriptionTier: tier,
          subscriptionExpiresAt: expires.toISOString().slice(0, 10),
        });
      },

      createPlaylist: (name) => {
        const me = get().getCurrentUser();
        if (!me) return { ok: false, error: "وارد نشده‌اید." };
        const count = get().playlists.filter((p) => p.ownerId === me.id).length;
        if (!canCreatePlaylist(me.subscriptionTier, count)) {
          return { ok: false, error: "به سقف تعداد پلی‌لیست اشتراک خود رسیده‌اید." };
        }
        const playlist: Playlist = {
          id: uid("pl"),
          ownerId: me.id,
          name,
          trackIds: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({
          playlists: [...s.playlists, playlist],
          recentPlaylistIds: [playlist.id, ...s.recentPlaylistIds].slice(0, 10),
        }));
        return { ok: true, playlist };
      },

      renamePlaylist: (id, name) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p
          ),
        })),

      deletePlaylist: (id) =>
        set((s) => ({
          playlists: s.playlists.filter((p) => p.id !== id),
          recentPlaylistIds: s.recentPlaylistIds.filter((x) => x !== id),
        })),

      addTrackToPlaylist: (playlistId, trackId) => {
        const pl = get().playlists.find((p) => p.id === playlistId);
        if (!pl) return { ok: false, error: "پلی‌لیست یافت نشد." };
        if (pl.trackIds.includes(trackId)) return { ok: true };
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? { ...p, trackIds: [...p.trackIds, trackId], updatedAt: new Date().toISOString() }
              : p
          ),
        }));
        get().touchRecentPlaylist(playlistId);
        return { ok: true };
      },

      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? {
                  ...p,
                  trackIds: p.trackIds.filter((id) => id !== trackId),
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        })),

      touchRecentPlaylist: (id) =>
        set((s) => ({
          recentPlaylistIds: [id, ...s.recentPlaylistIds.filter((x) => x !== id)].slice(0, 10),
        })),

      addTrack: (track) => {
        const created: Track = {
          ...track,
          id: uid("track"),
          streams: 0,
          listeners: 0,
          createdAt: new Date().toISOString(),
        };
        set((s) => {
          let albums = s.albums;
          if (created.albumId) {
            albums = albums.map((a) =>
              a.id === created.albumId
                ? { ...a, trackIds: [...a.trackIds, created.id] }
                : a
            );
          }
          return { tracks: [...s.tracks, created], albums };
        });
        return created;
      },

      updateTrack: (id, patch) =>
        set((s) => ({
          tracks: s.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      deleteTrack: (id) =>
        set((s) => ({
          tracks: s.tracks.filter((t) => t.id !== id),
          albums: s.albums.map((a) => ({
            ...a,
            trackIds: a.trackIds.filter((tid) => tid !== id),
          })),
          playlists: s.playlists.map((p) => ({
            ...p,
            trackIds: p.trackIds.filter((tid) => tid !== id),
          })),
        })),

      addAlbum: (album) => {
        const created: Album = {
          ...album,
          id: uid("album"),
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ albums: [...s.albums, created] }));
        return created;
      },

      updateAlbum: (id, patch) =>
        set((s) => ({
          albums: s.albums.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),

      deleteAlbum: (id) =>
        set((s) => ({
          albums: s.albums.filter((a) => a.id !== id),
          tracks: s.tracks.map((t) =>
            t.albumId === id ? { ...t, albumId: undefined } : t
          ),
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),

      markAllNotificationsRead: () => {
        const me = get().currentUserId;
        if (!me) return;
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.userId === me ? { ...n, read: true } : n
          ),
        }));
      },

      deleteNotification: (id) =>
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        })),

      addNotification: (n) =>
        set((s) => ({
          notifications: [
            ...s.notifications,
            { ...n, id: uid("notif"), read: false, createdAt: new Date().toISOString() },
          ],
        })),

      approveArtist: (userId) => {
        set((s) => ({
          users: s.users.map((u) =>
            u.id === userId && u.artistProfile
              ? {
                  ...u,
                  artistProfile: {
                    ...u.artistProfile,
                    status: "approved" as ArtistStatus,
                    verified: true,
                    rejectionReason: undefined,
                  },
                }
              : u
          ),
        }));
        get().addNotification({
          userId,
          title: "حساب تأیید شد",
          body: "حساب هنرمندی شما تأیید شد. می‌توانید آثار خود را منتشر کنید.",
          href: "/artist-panel",
        });
      },

      rejectArtist: (userId, reason) => {
        set((s) => ({
          users: s.users.map((u) =>
            u.id === userId && u.artistProfile
              ? {
                  ...u,
                  artistProfile: {
                    ...u.artistProfile,
                    status: "rejected" as ArtistStatus,
                    verified: false,
                    rejectionReason: reason,
                  },
                }
              : u
          ),
        }));
        get().addNotification({
          userId,
          title: "درخواست رد شد",
          body: `علت رد: ${reason}`,
        });
      },

      replyTicket: (ticketId, body) => {
        const me = get().getCurrentUser();
        if (!me) return;
        set((s) => ({
          tickets: s.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: "answered" as TicketStatus,
                  messages: [
                    ...t.messages,
                    {
                      id: uid("tm"),
                      senderId: me.id,
                      body,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : t
          ),
        }));
        const ticket = get().tickets.find((t) => t.id === ticketId);
        if (ticket && me.role !== "listener") {
          get().addNotification({
            userId: ticket.userId,
            title: "پاسخ تیکت",
            body: "پشتیبان به تیکت شما پاسخ داد.",
            href: "/settings",
          });
        }
      },

      setTicketStatus: (ticketId, status) =>
        set((s) => ({
          tickets: s.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
        })),

      settlePayout: (payoutId) =>
        set((s) => ({
          payouts: s.payouts.map((p) =>
            p.id === payoutId ? { ...p, paymentStatus: "settled" } : p
          ),
        })),

      updatePrices: (prices) => set({ prices }),

      recordStream: (trackId) => {
        const me = get().getCurrentUser();
        if (!me) return { ok: false, error: "وارد نشده‌اید." };
        const day = todayISO();
        let daily = me.dailyStreamCount;
        if (me.dailyStreamDate !== day) daily = 0;
        if (!canStream(me.subscriptionTier, daily)) {
          return { ok: false, error: "سقف استریم روزانه اشتراک پایه به پایان رسیده است." };
        }
        get().updateUser(me.id, {
          dailyStreamCount: daily + 1,
          dailyStreamDate: day,
        });
        set((s) => ({
          tracks: s.tracks.map((t) =>
            t.id === trackId
              ? { ...t, streams: t.streams + 1, listeners: t.listeners + (daily === 0 ? 1 : 0) }
              : t
          ),
        }));
        return { ok: true };
      },
    }),
    {
      name: "melody-app-v1",
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        users: state.users,
        tracks: state.tracks,
        albums: state.albums,
        playlists: state.playlists,
        notifications: state.notifications,
        tickets: state.tickets,
        payouts: state.payouts,
        prices: state.prices,
        recentPlaylistIds: state.recentPlaylistIds,
      }),
    }
  )
);

export function homePathForRole(role: UserRole): string {
  if (role === "admin" || role === "support") return "/admin/tickets";
  return "/home";
}
