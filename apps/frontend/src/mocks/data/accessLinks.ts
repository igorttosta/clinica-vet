import type { AccessLinkChannel, AccessLinkPurpose } from "shared-types";
import { mockCredentials } from "./credentials";

type Credential = (typeof mockCredentials)[number];

const TTL = 24 * 60 * 60 * 1000;

interface AccessLink {
  token: string;
  userId: string;
  expiresAt: number;
  used: boolean;
}

// Faz o papel da caixa de entrada da pessoa. Só existe no mock (ver /teste/mensagens).
export interface SentMessage {
  id: string;
  channel: AccessLinkChannel;
  to: string;
  name: string;
  purpose: AccessLinkPurpose;
  token: string;
  sentAt: string;
}

export const mockAccessLinks: AccessLink[] = [];
export const mockSentMessages: SentMessage[] = [];

export const linkPurpose = (user: Credential): AccessLinkPurpose =>
  user.accountStatus === "PENDENTE_ATIVACAO" ? "PRIMEIRO_ACESSO" : "NOVA_SENHA";

export function invalidateAccessLinks(userId: string) {
  mockAccessLinks.filter((l) => l.userId === userId).forEach((l) => (l.used = true));
}

// Cria o link e "envia". Um link novo invalida os anteriores da mesma pessoa.
export function sendAccessLink(user: Credential, channel: AccessLinkChannel) {
  invalidateAccessLinks(user.id);

  const token = crypto.randomUUID();
  mockAccessLinks.push({ token, userId: user.id, expiresAt: Date.now() + TTL, used: false });

  const to = channel === "EMAIL" ? user.email : user.phone!;
  mockSentMessages.unshift({
    id: crypto.randomUUID(),
    channel,
    to,
    name: user.name,
    purpose: linkPurpose(user),
    token,
    sentAt: new Date().toISOString(),
  });
  return { channel, sentTo: to };
}

export function findAccessLink(token: string) {
  const link = mockAccessLinks.find(
    (l) => l.token === token && !l.used && l.expiresAt > Date.now()
  );
  const user = link && mockCredentials.find((c) => c.id === link.userId);
  return link && user ? { link, user } : null;
}
