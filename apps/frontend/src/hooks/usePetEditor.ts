"use client";

import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreatePetInput, PetProfile } from "shared-types";
import { petsApi } from "@/lib/api/pets";
import { clientPetsKey } from "./useClientPets";

// O que fazer com a foto ao salvar: enviar uma nova, remover a atual ou deixar como está.
export type PhotoChange = { kind: "set"; file: File } | { kind: "remove" } | null;

interface SaveArgs {
  pet: PetProfile | null; // pet em edição; null = cadastrando
  data: CreatePetInput;
  active: boolean; // só vale na edição; ao cadastrar o pet nasce ativo
  photo: PhotoChange;
}

// Salva o formulário do pet. Na API são chamadas separadas: primeiro os dados
// (cadastro ou edição) e depois a foto. `clientId` só é preciso para cadastrar.
export function usePetEditor(clientId?: string) {
  const queryClient = useQueryClient();

  // Pet que já foi gravado nesta tentativa. Se a foto falhar depois do cadastro,
  // o "salvar" seguinte atualiza esse pet em vez de cadastrar outro igual.
  const savedRef = useRef<PetProfile | null>(null);

  const mutation = useMutation({
    mutationFn: async ({ pet, data, active, photo }: SaveArgs) => {
      const existing = savedRef.current ?? pet;
      let saved: PetProfile;
      if (existing) {
        saved = await petsApi.update(existing.id, { ...data, active: pet ? active : true });
      } else {
        if (!clientId) throw new Error("Cliente não informado.");
        saved = await petsApi.create(clientId, data);
      }
      savedRef.current = saved;

      try {
        if (photo?.kind === "set") {
          saved = await petsApi.uploadPhoto(saved.id, photo.file);
        } else if (photo?.kind === "remove" && saved.photoUrl) {
          saved = await petsApi.removePhoto(saved.id);
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : "erro desconhecido.";
        throw new Error(`Os dados foram salvos, mas a foto não: ${reason}`);
      }
      return saved;
    },
    // onSettled: mesmo se só a foto falhar, o pet já mudou e as listas precisam atualizar.
    onSettled: () => {
      const owner = savedRef.current?.clientId ?? clientId;
      if (owner) queryClient.invalidateQueries({ queryKey: clientPetsKey(owner) });
      queryClient.invalidateQueries({ queryKey: ["pets"] });
    },
  });

  return {
    save: mutation.mutate,
    isPending: mutation.isPending,
    error: mutation.error,
    // Chamar ao abrir o formulário: esquece o pet da tentativa anterior e o erro.
    reset: () => {
      savedRef.current = null;
      mutation.reset();
    },
  };
}
