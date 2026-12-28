"use client";

import { Icon } from "@/components/icon";

export default function ProfessionalError({ retry }: { retry: () => void }) {
  return (
    <section className="panel message message-error" role="alert">
      <Icon name="warning" />
      <h1 className="display message-title">A tela não carregou</h1>
      <p>Não foi possível buscar os dados. O que já estava salvo continua salvo.</p>
      <button className="button button-secondary" type="button" onClick={retry}>
        Tentar de novo
      </button>
    </section>
  );
}
