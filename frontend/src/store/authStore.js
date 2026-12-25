import { create } from "zustand";
import apiClient, { ensureCsrfCookie } from "../api/client";

const useAuthStore = create((set) => ({
  user: null,
  initialized: false,
  loading: false,

  initAuth: async () => {
    try {
      await ensureCsrfCookie();
      const { data } = await apiClient.get("/auth/me/");
      set({ user: data, initialized: true });
    } catch {
      set({ user: null, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      await ensureCsrfCookie();
      const { data } = await apiClient.post("/auth/login/", { email, password });
      set({ user: data.user, loading: false, initialized: true });
      return data.user;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  register: async (payload) => {
    set({ loading: true });
    try {
      await ensureCsrfCookie();
      const { data } = await apiClient.post("/auth/register/", payload);
      set({ user: data.user, loading: false, initialized: true });
      return data.user;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await ensureCsrfCookie();
      await apiClient.post("/auth/logout/");
    } finally {
      set({ user: null });
    }
  },

  updateProfile: async (payload) => {
    const { data } = await apiClient.patch("/auth/me/", payload);
    set({ user: data });
    return data;
  },
}));

export default useAuthStore;
