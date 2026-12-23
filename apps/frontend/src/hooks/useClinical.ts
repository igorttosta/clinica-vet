"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  allergiesApi,
  catalogApi,
  conditionsApi,
  consultationsApi,
  examsApi,
  medicationsApi,
  vaccinesApi,
  weightsApi,
} from "@/lib/api/clinical";

// Tudo do prontuário de um pet fica sob ["pet-record", petId, <recurso>].
export const recordKey = (petId: string, resource: string) =>
  ["pet-record", petId, resource] as const;

interface PetCollectionApi<T, I> {
  list: (petId: string) => Promise<T[]>;
  create: (petId: string, input: I) => Promise<T>;
  update: (id: string, input: I) => Promise<T>;
}

// Lista + salvar (cadastrar ou editar) de um registro do pet.
function createRecordHooks<T, I>(
  resource: string,
  api: PetCollectionApi<T, I>,
  // Outros recursos que o salvamento também altera.
  alsoInvalidate: string[] = []
) {
  return {
    useList: (petId: string) =>
      useQuery({
        queryKey: recordKey(petId, resource),
        queryFn: () => api.list(petId),
      }),

    // Com `id` edita; sem `id` cadastra.
    useSave: (petId: string) => {
      const queryClient = useQueryClient();
      return useMutation<T, Error, { id?: string; input: I }>({
        mutationFn: ({ id, input }) =>
          id ? api.update(id, input) : api.create(petId, input),
        onSuccess: () =>
          Promise.all(
            [resource, ...alsoInvalidate].map((name) =>
              queryClient.invalidateQueries({ queryKey: recordKey(petId, name) })
            )
          ),
      });
    },
  };
}

const weights = createRecordHooks("weights", weightsApi);
export const usePetWeights = weights.useList;
export const useSaveWeight = weights.useSave;

const allergies = createRecordHooks("allergies", allergiesApi);
export const usePetAllergies = allergies.useList;
export const useSaveAllergy = allergies.useSave;

const conditions = createRecordHooks("conditions", conditionsApi);
export const usePetConditions = conditions.useList;
export const useSaveCondition = conditions.useSave;

const vaccines = createRecordHooks("vaccines", vaccinesApi);
export const usePetVaccines = vaccines.useList;
export const useSaveVaccine = vaccines.useSave;

const medications = createRecordHooks("medications", medicationsApi);
export const usePetMedications = medications.useList;
export const useSaveMedication = medications.useSave;

// O peso medido na consulta também vai para o histórico de peso.
const consultations = createRecordHooks("consultations", consultationsApi, ["weights"]);
export const usePetConsultations = consultations.useList;
export const useSaveConsultation = consultations.useSave;

const exams = createRecordHooks("exams", examsApi);
export const usePetExams = exams.useList;
export const useSaveExam = exams.useSave;

// ── Ações da consulta ────────────────────────────────────────────────────────

export type ConsultationAction =
  | { type: "finalize"; id: string }
  | { type: "cancel"; id: string }
  | { type: "reopen"; id: string; password: string };

export function useConsultationAction(petId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: ConsultationAction) => {
      switch (action.type) {
        case "finalize":
          return consultationsApi.finalize(action.id);
        case "cancel":
          return consultationsApi.cancel(action.id);
        case "reopen":
          return consultationsApi.reopen(action.id, action.password);
      }
    },
    // Cancelar também tira o peso da consulta do histórico.
    onSettled: () =>
      Promise.all(
        ["consultations", "weights"].map((name) =>
          queryClient.invalidateQueries({ queryKey: recordKey(petId, name) })
        )
      ),
  });
}

// ── Ações do exame ───────────────────────────────────────────────────────────

export type ExamAction =
  | { type: "visibility"; id: string; shared: boolean }
  | { type: "upload"; id: string; files: File[] }
  | { type: "removeFile"; id: string; fileId: string };

export function useExamAction(petId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: ExamAction) => {
      switch (action.type) {
        case "visibility":
          return examsApi.setVisibility(action.id, action.shared);
        case "removeFile":
          return examsApi.removeFile(action.id, action.fileId);
        case "upload": {
          // Um por vez: se um falhar, os anteriores já ficaram salvos e o erro diz qual foi.
          let result;
          for (const file of action.files) {
            try {
              result = await examsApi.uploadFile(action.id, file);
            } catch (error) {
              const reason = error instanceof Error ? error.message : "erro desconhecido";
              throw new Error(`${file.name}: ${reason}`);
            }
          }
          return result;
        }
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: recordKey(petId, "exams") }),
  });
}

// ── Catálogos ────────────────────────────────────────────────────────────────

// Mudam raramente: não precisam recarregar a cada abertura de formulário.
const FIVE_MINUTES = 5 * 60 * 1000;

export const useVaccineCatalog = () =>
  useQuery({ queryKey: ["catalog", "vaccines"], queryFn: catalogApi.vaccines, staleTime: FIVE_MINUTES });

export const useMedicationCatalog = () =>
  useQuery({ queryKey: ["catalog", "medications"], queryFn: catalogApi.medications, staleTime: FIVE_MINUTES });

export const useExamTypeCatalog = () =>
  useQuery({ queryKey: ["catalog", "exam-types"], queryFn: catalogApi.examTypes, staleTime: FIVE_MINUTES });
