"use client";

import { useState } from "react";

// Abre/fecha o diálogo de um registro (novo = null). O registro continua no estado
// ao fechar, para o formulário não mudar de título durante a animação de saída.
export function useRecordDialog<T>() {
  const [state, setState] = useState<{ open: boolean; record: T | null }>({
    open: false,
    record: null,
  });
  return {
    open: state.open,
    record: state.record,
    show: (record: T | null = null) => setState({ open: true, record }),
    close: () => setState((previous) => ({ ...previous, open: false })),
  };
}

type FormValues = Record<string, string | boolean>;

// Estado de um formulário clínico: valores, erros só depois de tentar salvar e
// um `submit` que só chama o envio quando não há erro.
export function useRecordForm<S extends FormValues>(
  initial: S,
  validate: (values: S) => Partial<Record<keyof S, string>>
) {
  const [values, setValues] = useState<S>(initial);
  const [submitted, setSubmitted] = useState(false);
  const errors = validate(values);

  return {
    values,
    set: <K extends keyof S>(key: K, value: S[K]) =>
      setValues((previous) => ({ ...previous, [key]: value })),
    // Mensagem do campo, depois da primeira tentativa de salvar.
    error: (key: keyof S) => (submitted ? errors[key] : undefined),
    submit: (send: () => void) => () => {
      setSubmitted(true);
      // Os validadores devolvem todas as chaves (sem erro = undefined): conta só as mensagens.
      if (!Object.values(errors).some(Boolean)) send();
    },
  };
}
