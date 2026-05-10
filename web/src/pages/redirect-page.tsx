import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useEffect } from "react";

import { resolveLink } from "../lib/api";

export function RedirectPage() {
  const { shortCode } = useParams({ from: "/$shortCode" });

  const linkQuery = useQuery({
    queryKey: ["resolve-link", shortCode],
    queryFn: () => resolveLink(shortCode),
    retry: false
  });

  useEffect(() => {
    if (linkQuery.data?.originalUrl) {
      window.location.replace(linkQuery.data.originalUrl);
    }
  }, [linkQuery.data?.originalUrl]);

  if (linkQuery.isError) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#E4E6EC] px-4 text-[#1F2025]">
        <section className="w-full max-w-[580px] rounded-lg bg-[#F9F9FB] px-6 py-12 text-center shadow-sm sm:px-10">
          <img alt="brev.ly" className="mx-auto h-10 w-auto" src="/Logo.svg" />
          <h1 className="mt-6 text-xl font-bold">Link nao encontrado</h1>
          <p className="mx-auto mt-4 max-w-sm text-sm font-semibold text-[#74798B]">
            O endereco informado nao existe ou foi removido.
          </p>
          <a className="button-primary mt-6" href="/">
            Voltar
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#E4E6EC] px-4 text-[#1F2025]">
      <section className="w-full max-w-[580px] rounded-lg bg-[#F9F9FB] px-6 py-12 text-center shadow-sm sm:px-10">
        <img alt="brev.ly" className="mx-auto h-10 w-auto" src="/Logo.svg" />
        <h1 className="mt-6 text-xl font-bold">Redirecionando...</h1>
        <p className="mx-auto mt-5 max-w-sm text-sm font-semibold text-[#74798B]">
          O link sera aberto automaticamente em alguns instantes.
        </p>
        <p className="mt-1 text-sm font-semibold text-[#74798B]">
          Nao foi redirecionado?{" "}
          {linkQuery.data?.originalUrl ? (
            <a className="text-[#2C46B1] underline" href={linkQuery.data.originalUrl}>
              Acesse aqui
            </a>
          ) : (
            <span className="text-[#2C46B1]">Acesse aqui</span>
          )}
        </p>
      </section>
    </main>
  );
}
