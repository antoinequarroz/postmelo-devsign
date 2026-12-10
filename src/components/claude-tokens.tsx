"use client";

import { Check, Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Empty } from "@/components/bits";
import { Button } from "@/components/ui";
import { api } from "@/lib/store";
import { relative } from "@/lib/utils";

type Token = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

/** Tokens that let Claude (or another assistant) read and draw in DevSign through its MCP server. */
export function ClaudeTokens({ origin }: { origin: string }) {
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const load = () =>
    api<{ tokens: Token[] }>("/api/tokens")
      .then((r) => setTokens(r.tokens))
      .catch((e) => toast.error((e as Error).message));
  useEffect(() => void load(), []);

  const base = origin || (typeof location === "undefined" ? "" : location.origin);
  const command = fresh ? `claude mcp add --transport http devsign ${base}/api/mcp --header "Authorization: Bearer ${fresh}"` : "";

  const create = async () => {
    try {
      const { token } = await api<{ token: { value: string } }>("/api/tokens", { json: { name: "Claude" } });
      setFresh(token.value);
      setCopied(false);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const remove = async (id: string) => {
    try {
      await api(`/api/tokens/${id}`, { method: "DELETE" });
      load();
      toast("Jeton révoqué");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4 max-sm:flex-col max-sm:items-start">
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-medium">Claude et les autres assistants</h2>
          <p className="mt-0.5 text-[13px] text-ink-3">Un jeton laisse un assistant lire tes fichiers et dessiner dedans, sous ton nom. Ce qu&apos;il fait apparaît en direct dans l&apos;éditeur.</p>
        </div>
        <Button onClick={create}>
          <Plus className="size-4" strokeWidth={1.8} aria-hidden />
          Créer un jeton
        </Button>
      </div>

      {fresh && (
        <div className="mt-4 rounded-lg border border-line-strong bg-surface-2 p-3">
          <p className="text-[12.5px] text-ink-2">Copie cette commande maintenant : le jeton ne sera plus affiché. Colle-la dans un terminal pour brancher Claude Code, ou donne l&apos;adresse <span className="font-mono">{base}/api/mcp</span> et le jeton à un autre assistant.</p>
          <pre className="scroll-thin mt-2 overflow-x-auto whitespace-pre rounded-md bg-bg-2 p-2.5 font-mono text-[12px]">{command}</pre>
          <Button
            size="sm"
            className="mt-2"
            onClick={() =>
              navigator.clipboard?.writeText(command).then(() => {
                setCopied(true);
                toast("Commande copiée");
              })
            }
          >
            {copied ? <Check className="size-3.5" strokeWidth={1.8} aria-hidden /> : <Copy className="size-3.5" strokeWidth={1.8} aria-hidden />}
            Copier la commande
          </Button>
        </div>
      )}

      <div className="mt-3">
        {tokens && !tokens.length ? (
          <Empty>Aucun jeton. Crée-en un pour brancher Claude.</Empty>
        ) : (
          <ul>
            {(tokens ?? []).map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px]">{t.name}</p>
                  <p className="truncate text-[11.5px] text-ink-3">
                    Créé {relative(t.createdAt)} · {t.lastUsedAt ? `utilisé ${relative(t.lastUsedAt)}` : "jamais utilisé"}
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => remove(t.id)} aria-label={`Révoquer le jeton ${t.name}`}>
                  <Trash2 className="size-3.5" strokeWidth={1.8} aria-hidden />
                  Révoquer
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
