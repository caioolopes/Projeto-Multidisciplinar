import AppShell from "../../components/AppShell";
import { Icon } from "../../components/finance";
import { supportUrl } from "../../config/support";

export default function SupportPage() {
  return (
    <AppShell title="Suporte" subtitle="Encontre ajuda para usar o CaixaCerto.">
      <section className="panel support-panel">
        <span className="support-icon">
          <Icon name="help" size={24} />
        </span>
        <h2>
          {supportUrl ? "Fale com o suporte" : "Canal de suporte indisponível"}
        </h2>
        {supportUrl ? (
          <>
            <p>
              Use o canal oficial configurado para entrar em contato com a
              equipe do CaixaCerto.
            </p>
            <a
              className="button primary"
              href={supportUrl}
              target={supportUrl.startsWith("http") ? "_blank" : undefined}
              rel={
                supportUrl.startsWith("http")
                  ? "noopener noreferrer"
                  : undefined
              }
            >
              Abrir canal de suporte <Icon name="chevron" size={15} />
            </a>
          </>
        ) : (
          <>
            <p>
              O canal oficial ainda não foi configurado. Nenhum endereço de
              contato está disponível no momento.
            </p>
            <p className="support-note">
              Quando definido, o canal poderá ser configurado em{" "}
              <code>NEXT_PUBLIC_SUPPORT_URL</code>.
            </p>
          </>
        )}
      </section>
    </AppShell>
  );
}
