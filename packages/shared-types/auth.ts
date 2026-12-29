export type Role =
  | "ADMIN"
  | "VETERINARIO"
  | "ATENDENTE"
  | "BANHO_TOSA"
  | "CLIENTE";

export interface Address {
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
}

export type AccountStatus = "PENDENTE_ATIVACAO" | "ATIVO" | "INATIVO";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  cpf: string;
  birthDate: string | null;
  phone: string | null;
  address: Address;
  role: Role;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
}

// Como o link de criar/trocar a senha chega à pessoa. A clínica nunca vê o link:
// só escolhe o canal, e o sistema envia para o contato cadastrado.
export type AccessLinkChannel = "EMAIL" | "WHATSAPP";

export type AccessLinkPurpose = "PRIMEIRO_ACESSO" | "NOVA_SENHA";

export interface ForgotPasswordInput {
  email: string;
}

// O que a tela de criar senha sabe sobre um link válido.
export interface AccessLinkInfo {
  name: string;
  email: string;
  purpose: AccessLinkPurpose;
}

export interface SetPasswordInput {
  token: string;
  password: string;
}

export interface SetPasswordResponse {
  // null quando a conta está inativa: a senha é gravada, mas não entra.
  session: LoginResponse | null;
}

export interface SendAccessLinkInput {
  channel: AccessLinkChannel;
}

export interface SendAccessLinkResponse {
  channel: AccessLinkChannel;
  sentTo: string;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  cpf: string;
  phone: string;
  role: Exclude<Role, "CLIENTE">;
  // Obrigatório para VETERINARIO (formato UF-número).
  crmv?: string;
  // Obrigatório para BANHO_TOSA.
  groomerType?: "BANHISTA" | "TOSADOR";
  // Senha de quem está cadastrando.
  confirmPassword: string;
}

export interface InactiveAccountError {
  message: string;
  reactivatable: boolean;
}

// Dados que o próprio usuário pode alterar no seu perfil.
// E-mail e CPF ficam de fora: identificam a conta e só mudam via clínica.
export interface UpdateMyProfileInput {
  name: string;
  birthDate: string | null;
  phone: string | null;
  address: Address;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface InactivateMyAccountInput {
  password: string;
}

export interface UpdateUserRoleInput {
  // Só no mock; na API real vem do JWT.
  actingUserId: string;
  role: Role;
  // Obrigatórios quando o novo perfil atende na agenda (ver CreateStaffInput).
  crmv?: string;
  groomerType?: "BANHISTA" | "TOSADOR";
  confirmPassword: string;
}

// Só o admin: altera os dados de qualquer conta, inclusive os que o próprio dono não muda.
export interface UpdateUserInput extends UpdateMyProfileInput {
  email: string;
  cpf: string;
  // Observações da clínica sobre o cliente. Ausente = não altera.
  notes?: string | null;
  // Senha de quem está alterando: obrigatória quando muda o CPF ou o e-mail.
  confirmPassword?: string;
}

// Desativar ou reativar o acesso de um funcionário (cliente tem o bloqueio próprio).
export interface UpdateUserStatusInput {
  status: "ATIVO" | "INATIVO";
  confirmPassword: string;
}
