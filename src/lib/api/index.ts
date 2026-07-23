import { useAppStore } from "@/stores/appStore";
import type { Album, Track, User } from "@/lib/types";

/** Thin API layer for Phase 2 swap to Django REST */
export const api = {
  getCurrentUser: (): User | null => useAppStore.getState().getCurrentUser(),
  getUsers: (): User[] => useAppStore.getState().users,
  getTracks: (): Track[] => useAppStore.getState().tracks,
  getAlbums: (): Album[] => useAppStore.getState().albums,
  getTrack: (id: string) => useAppStore.getState().getTrack(id),
  getAlbum: (id: string) => useAppStore.getState().getAlbum(id),
  getUser: (id: string) => useAppStore.getState().getUser(id),
  getPlaylists: () => useAppStore.getState().playlists,
  getNotifications: () => useAppStore.getState().notifications,
  getTickets: () => useAppStore.getState().tickets,
  getPayouts: () => useAppStore.getState().payouts,
  getPrices: () => useAppStore.getState().prices,
};
