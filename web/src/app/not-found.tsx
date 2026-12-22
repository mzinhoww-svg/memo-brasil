import { Button } from "@/components/revela/Button";
import { TelaDeAviso } from "@/components/revela/CascaSite";

export default function NotFound() {
  return (
    <TelaDeAviso pose="perdida" titulo="Essa página não existe." frase="Procuramos em todos os rolos e nada. Confira o endereço ou volte ao início.">
      <Button href="/" variant="primario">Voltar ao início</Button>
      <Button variant="secundario" href="/entrar#codigo">Tenho um convite</Button>
    </TelaDeAviso>
  );
}
