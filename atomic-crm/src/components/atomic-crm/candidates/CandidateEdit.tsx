import { useNotify, useRedirect } from "ra-core";
import { Edit } from "@/components/admin/edit";
import { SimpleForm } from "@/components/admin/simple-form";

import { CandidateInputs } from "./CandidateInputs";

const CandidateEdit = () => {
  const notify = useNotify();
  const redirect = useRedirect();

  const onSuccess = (data: { id: string }) => {
    notify("Candidate updated successfully", { type: "success" });
    redirect("show", "candidates", data.id);
  };

  // Transform function to log form submission payload
  const transform = (data: any) => {
    console.log("CandidateEdit - Form submission transform:", {
      branch_ids: data.branch_ids,
      profession_ids: data.profession_ids,
      fullData: data,
    });
    return data;
  };

  return (
    <Edit mutationOptions={{ onSuccess }} mutationMode="pessimistic">
      <SimpleForm transform={transform}>
        <CandidateInputs />
      </SimpleForm>
    </Edit>
  );
};

export default CandidateEdit;
