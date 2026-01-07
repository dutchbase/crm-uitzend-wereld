import { useNotify, useRedirect } from "ra-core";
import { Edit } from "@/components/admin/edit";
import { SimpleForm } from "@/components/admin/simple-form";

import { VacancyInputs } from "./VacancyInputs";

const VacancyEdit = () => {
  const notify = useNotify();
  const redirect = useRedirect();

  const onSuccess = (data: { id: string }) => {
    notify("Vacancy updated successfully", { type: "success" });
    redirect("show", "vacancies", data.id);
  };

  return (
    <Edit mutationOptions={{ onSuccess }} mutationMode="pessimistic">
      <SimpleForm>
        <VacancyInputs />
      </SimpleForm>
    </Edit>
  );
};

export default VacancyEdit;
