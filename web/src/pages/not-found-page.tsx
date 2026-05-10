export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-zinc-50 px-4 text-zinc-950">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Pagina nao encontrada</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Verifique o endereco digitado ou volte para a pagina inicial.
        </p>
        <a className="button-primary mt-6" href="/">
          Voltar
        </a>
      </section>
    </main>
  );
}
