import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Download, Link2, Loader2, Trash2 } from "lucide-react";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";

import {
  createLink,
  deleteLink,
  getExportUrl,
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

  const totalAccesses = useMemo(
    () =>
      linksQuery.data?.reduce((sum, link) => sum + link.accessCount, 0) ?? 0,
    [linksQuery.data],
  );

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
    <main className="min-h-screen bg-zinc-50 text-zinc-950">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-blue-600 text-white">
              <Link2 size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-semibold">Brev.ly</h1>
              <p className="text-sm text-zinc-500">Encurtador de URLs</p>
            </div>
          </div>

          <a className="button-secondary" href={getExportUrl()}>
            <Download size={18} />
            Exportar CSV
          </a>
        </header>

        <section className="grid flex-1 gap-6 lg:grid-cols-[380px_1fr]">
          <form className="panel h-fit space-y-5" onSubmit={handleSubmit}>
            <div>
              <h2 className="text-lg font-semibold">Novo link</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Cadastre uma URL e escolha um alias opcional.
              </p>
            </div>

            <label className="field">
              <span>URL original</span>
              <input
                required
                type="url"
                value={originalUrl}
                onChange={(event) => setOriginalUrl(event.target.value)}
                placeholder="https://exemplo.com/pagina"
              />
            </label>

            <label className="field">
              <span>Alias personalizado</span>
              <input
                maxLength={32}
                minLength={3}
                pattern="[a-zA-Z0-9_-]+"
                value={shortCode}
                onChange={(event) => setShortCode(event.target.value)}
                placeholder="meu-link"
              />
            </label>

            {createMutation.isError ? (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {createMutation.error.message}
              </p>
            ) : null}

            <button
              className="button-primary w-full"
              disabled={createMutation.isPending}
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

          <section className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Links" value={linksQuery.data?.length ?? 0} />
              <Metric label="Acessos" value={totalAccesses} />
              <Metric
                label="Status"
                value={linksQuery.isFetching ? "Atualizando" : "Online"}
              />
            </div>

            <div className="panel min-h-105">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Links cadastrados</h2>
                {linksQuery.isFetching ? (
                  <Loader2 className="animate-spin text-zinc-400" size={20} />
                ) : null}
              </div>

              {linksQuery.isLoading ? <ListSkeleton /> : null}

              {linksQuery.isError ? (
                <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                  Nao foi possivel carregar os links.
                </div>
              ) : null}

              {linksQuery.data?.length === 0 ? (
                <div className="grid min-h-72 place-items-center rounded-lg border border-dashed border-zinc-200">
                  <p className="text-sm text-zinc-500">
                    Nenhum link cadastrado.
                  </p>
                </div>
              ) : null}

              <div className="divide-y divide-zinc-100">
                {linksQuery.data?.map((link) => (
                  <article
                    className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center"
                    key={link.id}
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        className="block truncate text-base font-medium text-blue-700 hover:text-blue-800"
                        href={link.shortUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {link.shortUrl}
                      </a>
                      <p className="mt-1 truncate text-sm text-zinc-500">
                        {link.originalUrl}
                      </p>
                      <p className="mt-2 text-xs text-zinc-400">
                        Criado em{" "}
                        {new Intl.DateTimeFormat("pt-BR").format(
                          new Date(link.createdAt),
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="rounded-md bg-zinc-100 px-3 py-2 text-sm text-zinc-700">
                        {link.accessCount} acessos
                      </span>
                      <button
                        aria-label="Copiar link curto"
                        className="icon-button"
                        onClick={() => void handleCopy(link)}
                        type="button"
                      >
                        {copiedId === link.id ? (
                          <Check size={18} />
                        ) : (
                          <Copy size={18} />
                        )}
                      </button>
                      <button
                        aria-label="Remover link"
                        className="icon-button text-red-600 hover:bg-red-50"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(link.id)}
                        type="button"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3">
      <p className="text-xs font-medium uppercase text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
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
