"use client";

// Everything DevSign keeps lives in this browser for now (localStorage): the list of files and each file's layers.
// The API of the future back end replaces this file, nothing else.

import { type DNode, type FileMeta, templateNodes } from "./doc";
import { uid } from "./utils";

const FILES_KEY = "devsign:files";
const docKey = (id: string) => `devsign:doc:${id}`;

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

/** Fictional files, so the app never opens empty. */
const DEMO: FileMeta[] = [
  { id: "demo-lamio", name: "Lamio · Accueil", product: "lamio", author: "Camille Roux", updatedAt: ago(2), ticket: "LAM-42", demo: true },
  { id: "demo-cairn", name: "Cairn · Coffre", product: "cairn", author: "Léa Martin", updatedAt: ago(20), demo: true },
  { id: "demo-metricove", name: "Metricove · Calendrier", product: "metricove", author: "Marc Dubois", updatedAt: ago(30), ticket: "METRI-71", demo: true },
  { id: "demo-alfred", name: "Alfred · Prise de rendez-vous", product: "alfred", author: "Julie Favre", updatedAt: ago(75), demo: true },
  { id: "demo-orbi", name: "Orbi · Cockpit", product: "orbi", author: "Nora Keller", updatedAt: ago(120), demo: true },
  { id: "demo-stickup", name: "StickUp · Modèles", product: "stickup", author: "Camille Roux", updatedAt: ago(200), demo: true },
];

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** Files, most recently changed first: the ones made here, then the demo ones (with their changes, if any). */
export function listFiles(): FileMeta[] {
  const own = read<FileMeta[]>(FILES_KEY) ?? [];
  const ids = new Set(own.map((f) => f.id));
  return [...own, ...DEMO.filter((f) => !ids.has(f.id))].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const getFile = (id: string) => listFiles().find((f) => f.id === id) ?? null;

export function saveFile(meta: FileMeta) {
  const own = (read<FileMeta[]>(FILES_KEY) ?? []).filter((f) => f.id !== meta.id);
  write(FILES_KEY, [{ ...meta, updatedAt: new Date().toISOString() }, ...own]);
}

export function createFile(name: string, product: string, author: string): FileMeta {
  const meta: FileMeta = { id: uid(), name, product, author, updatedAt: new Date().toISOString() };
  saveFile(meta);
  return meta;
}

export function deleteFile(id: string) {
  write(FILES_KEY, (read<FileMeta[]>(FILES_KEY) ?? []).filter((f) => f.id !== id));
  try {
    localStorage.removeItem(docKey(id));
  } catch {}
}

export function loadDoc(meta: FileMeta): DNode[] {
  return read<DNode[]>(docKey(meta.id)) ?? templateNodes(meta.product);
}

export function saveDoc(id: string, nodes: DNode[]) {
  write(docKey(id), nodes);
}
