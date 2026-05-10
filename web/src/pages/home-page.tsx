import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Download, Link2, Loader2, Trash2 } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";

import {
  createLink,
  deleteLink,
  exportLinks,
  listLinks,
  type Link,
} from "../lib/api";

export function HomePage() {
  const queryClient = useQueryClient();
  const [originalUrl, setOriginalUrl] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const linksQuery = useQuery({
    queryKey: ["links"],
    queryFn: listLinks,
  });

  const createMutation = useMutation({
    mutationFn: createLink,
    onSuccess: async () => {
      setOriginalUrl("");
      setShortCode("");
      await queryClient.invalidateQueries({ queryKey: ["links"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteLink,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["links"] });
    },
  });

  const exportMutation = useMutation({
    mutationFn: exportLinks,
    onSuccess: (report) => {
      window.open(report.url, "_blank", "noopener,noreferrer");
    },
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await createMutation.mutateAsync({
      originalUrl,
      shortCode: shortCode || undefined,
    });
  }

  async function handleCopy(link: Link) {
    await navigator.clipboard.writeText(link.shortUrl);
    setCopiedId(link.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <main className="min-h-screen bg-[#E4E6EC] text-[#1F2025]">
      <div className="mx-auto flex min-h-screen w-full max-w-[960px] flex-col px-4 py-8 sm:px-6 md:justify-center md:py-12">
        <header className="mb-6 flex justify-center md:justify-start">
          <img alt="brev.ly" className="h-6 w-auto" src="/Logo.svg" />
        </header>

        <section className="grid gap-5 md:grid-cols-[380px_1fr] md:items-start">
          <form className="panel space-y-5" onSubmit={handleSubmit}>
            <div>
              <h1 className="text-xl font-bold">Novo link</h1>
            </div>

            <label className="field">
              <span>Link original</span>
              <input
                required
                type="url"
                value={originalUrl}
                onChange={(event) => setOriginalUrl(event.target.value)}
                placeholder="www.exemplo.com.br"
              />
            </label>

            <label className="field">
              <span>Link encurtado</span>
              <input
                maxLength={32}
                minLength={3}
                pattern="[a-zA-Z0-9_-]+"
                value={shortCode}
                onChange={(event) => setShortCode(event.target.value)}
                placeholder="brev.ly/"
              />
            </label>

            {createMutation.isError ? (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {createMutation.error.message}
              </p>
            ) : null}

            <button
              className="button-primary w-full"
              disabled={createMutation.isPending || !originalUrl}
              type="submit"
            >
              {createMutation.isPending ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <Link2 size={18} />
              )}
              Salvar link
            </button>
          </form>

          <section className="panel min-h-[260px]">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#E4E6EC] pb-4">
              <h2 className="text-xl font-bold">Meus links</h2>
              <button
                className="button-secondary"
                disabled={
                  exportMutation.isPending || !linksQuery.data?.length
                }
                onClick={() => exportMutation.mutate()}
                type="button"
              >
                {exportMutation.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                Baixar CSV
              </button>
            </div>

            {linksQuery.isFetching ? (
              <div className="mb-4 flex items-center gap-2 text-xs text-[#74798B]">
                <Loader2 className="animate-spin" size={16} />
                Atualizando links
              </div>
            ) : null}

            {linksQuery.isLoading ? <ListSkeleton /> : null}

            {linksQuery.isError ? (
              <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                Nao foi possivel carregar os links.
              </div>
            ) : null}

            {exportMutation.isError ? (
              <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                Nao foi possivel gerar o CSV.
              </div>
            ) : null}

            {linksQuery.data?.length === 0 ? <EmptyState /> : null}

            <div className="divide-y divide-[#E4E6EC]">
              {linksQuery.data?.map((link) => (
                <article
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"
                  key={link.id}
                >
                  <div className="min-w-0 flex-1">
                    <a
                      className="block truncate text-sm font-semibold text-[#2C46B1] hover:text-[#223A99]"
                      href={link.shortUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {link.shortUrl}
                    </a>
                    <p className="mt-1 truncate text-xs text-[#74798B]">
                      {link.originalUrl}
                    </p>
                  </div>

                  <span className="shrink-0 text-xs text-[#74798B] sm:self-center">
                    {link.accessCount} acessos
                  </span>
                  <div className="flex shrink-0 gap-2 sm:self-center">
                    <button
                      aria-label="Copiar link curto"
                      className="icon-button"
                      onClick={() => void handleCopy(link)}
                      type="button"
                    >
                      {copiedId === link.id ? (
                        <Check size={16} />
                      ) : (
                        <Copy size={16} />
                      )}
                    </button>
                    <button
                      aria-label="Remover link"
                      className="icon-button"
                      disabled={deleteMutation.isPending}
                      onClick={() => deleteMutation.mutate(link.id)}
                      type="button"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}

function EmptyState() {
  return (
    <div className="grid min-h-[150px] place-items-center text-center">
      <div>
        <Link2 className="mx-auto mb-3 text-[#74798B]" size={32} />
        <p className="text-[10px] font-semibold uppercase text-[#74798B]">
          Ainda nao existem links cadastrados
        </p>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          className="animate-pulse rounded-lg border border-zinc-100 p-4"
          key={index}
        >
          <div className="h-4 w-40 rounded bg-zinc-200" />
          <div className="mt-3 h-3 w-full max-w-lg rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}
