import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type DNode, type FileMeta, templateNodes, toSvg } from "@/lib/doc";
import { uid } from "@/lib/utils";

// One SQLite file in DATA_DIR (./data by default), opened once per process. SQLite ships with Node: nothing to build.

export type User = { id: string; name: string; email: string };
export type FileRow = FileMeta & { nodes: DNode[] };

const g = globalThis as unknown as { devsignDb?: DatabaseSync };

function open() {
  const dir = process.env.DATA_DIR?.trim() || join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, "devsign.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id_token TEXT, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS tokens (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, last_used_at TEXT);
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, product TEXT NOT NULL, ticket TEXT, author TEXT NOT NULL,
      nodes TEXT NOT NULL, thumb TEXT NOT NULL DEFAULT '', rev INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS assets (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, created_at TEXT NOT NULL);
  `);
  return db;
}

export const db = () => (g.devsignDb ??= open());

const now = () => new Date().toISOString();
const sha = (value: string) => createHash("sha256").update(value).digest("hex");

// ---- People, sessions, tokens

export function upsertUser(user: User) {
  db().prepare("INSERT INTO users (id, name, email, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, email = excluded.email").run(user.id, user.name, user.email, now());
  return user;
}

const SESSION_DAYS = 30;

export function startSession(userId: string, idToken: string | null) {
  const token = randomBytes(32).toString("base64url");
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (hash, user_id, id_token, expires_at) VALUES (?, ?, ?, ?)").run(sha(token), userId, idToken, Date.now() + SESSION_DAYS * 86_400_000);
  return { token, maxAge: SESSION_DAYS * 86_400 };
}

export function sessionUser(token: string): (User & { idToken: string | null }) | null {
  const row = db().prepare("SELECT u.id, u.name, u.email, s.id_token AS idToken FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires_at > ?").get(sha(token), Date.now());
  return (row as (User & { idToken: string | null }) | undefined) ?? null;
}

export const endSession = (token: string) => void db().prepare("DELETE FROM sessions WHERE hash = ?").run(sha(token));

export type TokenInfo = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

/** A new token for Claude or a script. Its value is shown once: only its hash is kept. */
export function createToken(userId: string, name: string) {
  const value = `dsn_${randomBytes(24).toString("base64url")}`;
  const id = uid();
  db().prepare("INSERT INTO tokens (id, user_id, name, hash, created_at) VALUES (?, ?, ?, ?, ?)").run(id, userId, name, sha(value), now());
  return { id, value };
}

export const listTokens = (userId: string) => db().prepare("SELECT id, name, created_at AS createdAt, last_used_at AS lastUsedAt FROM tokens WHERE user_id = ? ORDER BY created_at DESC").all(userId) as TokenInfo[];
export const deleteToken = (userId: string, id: string) => void db().prepare("DELETE FROM tokens WHERE id = ? AND user_id = ?").run(id, userId);

export function tokenUser(value: string): User | null {
  const row = db().prepare("SELECT u.id, u.name, u.email, t.id AS tokenId FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.hash = ?").get(sha(value)) as (User & { tokenId: string }) | undefined;
  if (!row) return null;
  db().prepare("UPDATE tokens SET last_used_at = ? WHERE id = ?").run(now(), row.tokenId);
  return { id: row.id, name: row.name, email: row.email };
}

// ---- Files

const META = "id, name, product, ticket, author, thumb, rev, updated_at AS updatedAt";
const meta = (row: Record<string, unknown>) => ({ ...row, ticket: row.ticket ?? undefined }) as FileMeta;

function thumbOf(nodes: DNode[]) {
  const frame = nodes.find((n) => n.type === "frame" && n.visible);
  // A thumbnail never needs more than the first frame, and stays small.
  const svg = toSvg(nodes.slice(0, 400), frame);
  return svg.length < 200_000 ? svg : "";
}

export const listFiles = () => (db().prepare(`SELECT ${META} FROM files ORDER BY updated_at DESC`).all() as Record<string, unknown>[]).map(meta);

export function getFile(id: string): FileRow | null {
  const row = db().prepare(`SELECT ${META}, nodes FROM files WHERE id = ?`).get(id) as (Record<string, unknown> & { nodes: string }) | undefined;
  return row ? { ...meta(row), nodes: JSON.parse(row.nodes) as DNode[] } : null;
}

export const fileRev = (id: string) => (db().prepare("SELECT rev FROM files WHERE id = ?").get(id) as { rev: number } | undefined)?.rev ?? null;

export function createFile(input: { name: string; product: string; author: string; start?: "blank" | "example"; nodes?: DNode[] }) {
  const id = uid();
  const nodes = input.nodes ?? (input.start === "example" ? templateNodes(input.product) : []);
  const at = now();
  db().prepare("INSERT INTO files (id, name, product, author, nodes, thumb, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, input.name, input.product, input.author, JSON.stringify(nodes), thumbOf(nodes), at, at);
  return getFile(id)!;
}

/**
 * Changes a file. With `baseRev`, the layers are only written if nobody else changed them since:
 * "conflict" otherwise, and the caller reads the file again.
 */
export function updateFile(id: string, change: { name?: string; product?: string; ticket?: string | null; nodes?: DNode[]; baseRev?: number }): FileRow | "conflict" | null {
  const current = getFile(id);
  if (!current) return null;
  if (change.nodes && change.baseRev !== undefined && change.baseRev !== current.rev) return "conflict";
  const nodes = change.nodes ?? current.nodes;
  db()
    .prepare("UPDATE files SET name = ?, product = ?, ticket = ?, nodes = ?, thumb = ?, rev = rev + ?, updated_at = ? WHERE id = ?")
    .run(change.name ?? current.name, change.product ?? current.product, change.ticket === undefined ? (current.ticket ?? null) : change.ticket, JSON.stringify(nodes), change.nodes ? thumbOf(nodes) : (current.thumb ?? ""), change.nodes ? 1 : 0, now(), id);
  return getFile(id);
}

export const deleteFile = (id: string) => void db().prepare("DELETE FROM files WHERE id = ?").run(id);

// ---- Images dropped in a file

export function createAsset(mime: string, data: Buffer) {
  const id = uid() + uid();
  db().prepare("INSERT INTO assets (id, mime, data, created_at) VALUES (?, ?, ?, ?)").run(id, mime, data, now());
  return id;
}

export const getAsset = (id: string) => (db().prepare("SELECT mime, data FROM assets WHERE id = ?").get(id) as { mime: string; data: Uint8Array } | undefined) ?? null;
