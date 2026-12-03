import type { ResourceItem, ResourceName, ResourceTypes } from './resources';
import {
  DataError,
  type ActionName,
  type AuthUser,
  type DataAdapter,
  type QueryOptions,
  type RuntimeInfo,
  type SignUpInput,
} from './types';

/**
 * Server Mode adapter.
 *
 * Talks to the SkillFolio Node + SQLite API. The API scopes every read and write
 * by the authenticated session, so hiding UI is never the only protection.
 */

const TOKEN_KEY = 'skillfolio.server.token';

export class ServerAdapter implements DataAdapter {
  mode = 'server' as const;
  private baseUrl: string;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  }

  private setToken(token: string | null): void {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    } catch {
      throw new DataError('The SkillFolio server is unreachable. Check that the API is running.', 503);
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    if (!response.ok) {
      const message =
        body && typeof body === 'object' && 'error' in body
          ? String((body as { error: unknown }).error)
          : `Request failed with status ${response.status}.`;
      if (response.status === 401) this.setToken(null);
      throw new DataError(message, response.status);
    }
    return body as T;
  }

  private buildQuery(options?: QueryOptions): string {
    const params = new URLSearchParams();
    if (options?.where) {
      const clean = Object.fromEntries(Object.entries(options.where).filter(([, value]) => value !== undefined));
      params.set('where', JSON.stringify(clean));
    }
    if (options?.search) params.set('search', JSON.stringify(options.search));
    if (options?.orderBy) params.set('orderBy', options.orderBy);
    if (options?.direction) params.set('direction', options.direction);
    if (options?.limit) params.set('limit', String(options.limit));
    const query = params.toString();
    return query ? `?${query}` : '';
  }

  async runtime(): Promise<RuntimeInfo> {
    try {
      const config = await this.request<{ demoMode: boolean; publicPortfolioSupported: boolean }>('/config');
      return {
        mode: 'server',
        demoMode: Boolean(config.demoMode),
        publicPortfolioSupported: Boolean(config.publicPortfolioSupported),
        storageLabel: 'School-hosted SQLite database',
      };
    } catch {
      return {
        mode: 'server',
        demoMode: false,
        publicPortfolioSupported: false,
        storageLabel: 'School-hosted SQLite database (API offline)',
      };
    }
  }

  auth = {
    signIn: async (email: string, password: string): Promise<AuthUser> => {
      const result = await this.request<{ token: string; user: AuthUser }>('/auth/signin', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      this.setToken(result.token);
      return result.user;
    },

    signUp: async (input: SignUpInput): Promise<AuthUser> => {
      const result = await this.request<{ token: string; user: AuthUser }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      this.setToken(result.token);
      return result.user;
    },

    demoSignIn: async (role: 'student' | 'admin'): Promise<AuthUser> => {
      const result = await this.request<{ token: string; user: AuthUser }>('/demo/signin', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      this.setToken(result.token);
      return result.user;
    },

    signOut: async (): Promise<void> => {
      try {
        await this.request('/auth/signout', { method: 'POST' });
      } finally {
        this.setToken(null);
      }
    },

    getSession: async (): Promise<AuthUser | null> => {
      if (!this.getToken()) return null;
      try {
        const result = await this.request<{ user: AuthUser }>('/auth/session');
        return result.user;
      } catch {
        return null;
      }
    },

    isDemoEnabled: (): boolean => true,
  };

  async list<K extends ResourceName>(resource: K, options?: QueryOptions): Promise<ResourceItem<K>[]> {
    return this.request<ResourceItem<K>[]>(`/resources/${resource}${this.buildQuery(options)}`);
  }

  async get<K extends ResourceName>(resource: K, id: string): Promise<ResourceItem<K> | null> {
    try {
      return await this.request<ResourceItem<K>>(`/resources/${resource}/${encodeURIComponent(id)}`);
    } catch (error) {
      if (error instanceof DataError && error.status === 404) return null;
      throw error;
    }
  }

  async create<K extends ResourceName>(resource: K, data: Partial<ResourceItem<K>>): Promise<ResourceItem<K>> {
    return this.request<ResourceItem<K>>(`/resources/${resource}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async update<K extends ResourceName>(resource: K, id: string, patch: Partial<ResourceItem<K>>): Promise<ResourceItem<K>> {
    return this.request<ResourceItem<K>>(`/resources/${resource}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  async remove(resource: ResourceName, id: string): Promise<void> {
    await this.request(`/resources/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async uploadFile(file: File): Promise<{ url: string; bytes: number }> {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new DataError('The file could not be read.', 500));
      reader.readAsDataURL(file);
    });
    return this.request<{ url: string; bytes: number }>('/uploads', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType: file.type, base64 }),
    });
  }

  async runAction<T = unknown>(name: ActionName, payload: Record<string, unknown>): Promise<T> {
    return this.request<T>(`/actions/${name}`, { method: 'POST', body: JSON.stringify(payload) });
  }

  async getPublicPortfolio(slug: string): Promise<Record<string, unknown> | null> {
    try {
      return await this.request<Record<string, unknown>>(`/public/portfolio/${encodeURIComponent(slug)}`);
    } catch {
      return null;
    }
  }
}
