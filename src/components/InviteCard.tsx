import { Check, Copy, Link2, MessageCircle } from "lucide-react";
import { useClipboard } from "../hooks/useClipboard";
import { useToast } from "./Toast";
import { Badge, Button, cx } from "./ui";

interface InviteCardProps {
  code: string;
  compact?: boolean;
}

export function InviteCard({ code, compact = false }: InviteCardProps) {
  const codeClip = useClipboard();
  const linkClip = useClipboard();
  const { push } = useToast();

  const inviteLink = `${window.location.origin}${window.location.pathname}#/room/${code}`;
  const waLink = `https://wa.me/?text=${encodeURIComponent(
    `SkillSignal session join karo — room code: ${code}\n${inviteLink}`,
  )}`;

  return (
    <div className={cx("rounded-card border border-line bg-surface", compact ? "p-4" : "p-5")}>
      <div className="flex items-center justify-between gap-2">
        <Badge tone="cyan">Invite</Badge>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
          Share to add participant
        </span>
      </div>

      <button
        onClick={async () => {
          const ok = await codeClip.copy(code);
          if (ok) push({ tone: "success", title: "Room code copied", desc: code });
        }}
        className="group mt-3 flex w-full items-center justify-between gap-2 rounded-panel border border-dashed border-line bg-surface2/50 px-4 py-3 transition-colors hover:border-accent/50"
        aria-label="Room code copy karo"
      >
        <span className="font-mono text-lg font-bold tracking-[0.12em] text-accent">{code}</span>
        {codeClip.copied ? (
          <Check size={17} className="text-lime" />
        ) : (
          <Copy size={17} className="text-dim transition-colors group-hover:text-accent" />
        )}
      </button>

      <div className="mt-3 flex flex-col gap-2">
        <Button
          variant="soft"
          size="sm"
          onClick={async () => {
            const ok = await linkClip.copy(inviteLink);
            if (ok) push({ tone: "success", title: "Invite link copied" });
          }}
        >
          {linkClip.copied ? <Check size={14} /> : <Link2 size={14} />}
          {linkClip.copied ? "Link copied!" : "Copy invite link"}
        </Button>
        <a href={waLink} target="_blank" rel="noreferrer">
          <Button variant="lime" size="sm" className="w-full" onClick={() => undefined}>
            <MessageCircle size={14} />
            WhatsApp pe bhejo
          </Button>
        </a>
      </div>

      {!compact && (
        <p className="mt-3 truncate rounded-ctl bg-surface2/40 px-2.5 py-1.5 font-mono text-[10px] text-faint">
          {inviteLink}
        </p>
      )}
    </div>
  );
}
