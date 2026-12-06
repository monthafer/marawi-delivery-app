import { createInitialDemoState } from "@/data/demo-data";
import type { PlatformState } from "@/types/domain";

const STORAGE_KEY = "marawi_logistics_platform_v1";

/**
 * Repository interface designed to be swapped cleanly with a Supabase/PostgreSQL
 * implementation in production without changing UI components.
 */
export interface PlatformRepository {
  loadState(): PlatformState;
  saveState(state: PlatformState): void;
  resetDemoData(): PlatformState;
}

class LocalStoragePlatformRepository implements PlatformRepository {
  loadState(): PlatformState {
    if (typeof window === "undefined") {
      return createInitialDemoState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialDemoState();
        this.saveState(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as PlatformState;
      if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.zones)) {
        const initial = createInitialDemoState();
        this.saveState(initial);
        return initial;
      }
      return parsed;
    } catch {
      return createInitialDemoState();
    }
  }

  saveState(state: PlatformState): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in demo mode
    }
  }

  resetDemoData(): PlatformState {
    const initial = createInitialDemoState();
    this.saveState(initial);
    return initial;
  }
}

export const platformRepository: PlatformRepository =
  new LocalStoragePlatformRepository();
