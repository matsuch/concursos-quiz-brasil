import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { track } from "@vercel/analytics";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/integrations/neon/client";

const MAX_MENSAGEM = 2000;

interface FeedbackDialogProps {
  /** O elemento que abre a caixa (vai em DialogTrigger asChild). */
  children: ReactNode;
  /** Texto inicial da mensagem, por exemplo a questão em que o erro foi visto. */
  contexto?: string;
}

/**
 * Caixa de sugestões aberta a qualquer visitante, com ou sem conta. Grava na
 * tabela `feedback` (neon/migrations/20261208_feedback.sql), que a Data API só
 * deixa inserir: ninguém lê as mensagens dos outros pelo site.
 */
export function FeedbackDialog({ children, contexto }: FeedbackDialogProps) {
  const [aberto, setAberto] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [contato, setContato] = useState("");
  const [enviando, setEnviando] = useState(false);
  const { pathname } = useLocation();
  const { toast } = useToast();

  const mensagemValida = mensagem.trim().length >= 3;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mensagemValida || enviando) return;

    setEnviando(true);
    const texto = contexto ? `${contexto}\n\n${mensagem.trim()}` : mensagem.trim();
    const { error } = await db.from("feedback").insert({
      mensagem: texto.slice(0, MAX_MENSAGEM),
      contato: contato.trim().slice(0, 200) || null,
      pagina: pathname.slice(0, 300),
    });
    setEnviando(false);

    if (error) {
      console.error("Erro ao enviar feedback:", error);
      toast({
        title: "Não foi possível enviar agora",
        description: "Tente de novo em alguns minutos.",
        variant: "destructive",
      });
      return;
    }

    track("feedback_enviado", { pagina: pathname });
    toast({ title: "Obrigado! Sua mensagem chegou." });
    setMensagem("");
    setContato("");
    setAberto(false);
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Dar feedback</DialogTitle>
          <DialogDescription>
            Achou um erro, sentiu falta de algo ou tem uma ideia? Conte aqui. Não precisa de conta.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feedback-mensagem">Mensagem</Label>
            <Textarea
              id="feedback-mensagem"
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              maxLength={MAX_MENSAGEM}
              rows={5}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="feedback-contato">Como falar com você (opcional)</Label>
            <Input
              id="feedback-contato"
              value={contato}
              onChange={(e) => setContato(e.target.value)}
              maxLength={200}
              autoComplete="email"
            />
            <p className="text-xs text-muted-foreground">E-mail ou usuário do Reddit, só se quiser resposta.</p>
          </div>
          <Button type="submit" className="w-full" disabled={!mensagemValida || enviando}>
            {enviando && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Enviar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
