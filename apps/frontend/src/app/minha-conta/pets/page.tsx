"use client";

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import PetsIcon from "@mui/icons-material/Pets";
import { MyPetPhotoActions } from "@/components/pets/MyPetPhotoActions";
import { PetCard } from "@/components/pets/PetCard";
import { ErrorState } from "@/components/common/ErrorState";
import { useMyPets } from "@/hooks/useMyPets";

export default function MeusPetsPage() {
  const { data: pets, isPending, isError, refetch } = useMyPets();

  return (
    <Box className="flex flex-col gap-4">
      <Typography variant="h5" component="h1">
        Meus pets
      </Typography>

      {isPending && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar seus pets." onRetry={() => refetch()} />
      )}

      {pets && pets.length === 0 && (
        <Paper variant="outlined" className="flex flex-col items-center gap-2 p-8 text-center">
          <PetsIcon color="disabled" fontSize="large" />
          <Typography>Você ainda não tem pets cadastrados.</Typography>
          <Typography variant="body2" color="text.secondary">
            Os pets são cadastrados pela nossa equipe na clínica. Assim que o seu for cadastrado, ele aparece aqui.
          </Typography>
        </Paper>
      )}

      {pets && pets.length > 0 && (
        <Grid container spacing={2}>
          {pets.map((pet) => (
            <Grid key={pet.id} size={{ xs: 12, sm: 6 }}>
              <PetCard
                pet={pet}
                href={`/minha-conta/pets/${pet.id}`}
                photoActions={<MyPetPhotoActions pet={pet} />}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
